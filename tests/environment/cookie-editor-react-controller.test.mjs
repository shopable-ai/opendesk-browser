import test from 'node:test';
import assert from 'node:assert/strict';
import {createCookieController} from '../../projects/cookie-editor/app/controller/cookie-controller.js';
import {createCookieSdkAdapter} from '../../projects/cookie-editor/app/adapters/browser-sdk.js';

const site='https://shop.example.com/account';
const base={name:'sid',value:'SECRET_FIXTURE',domain:'shop.example.com',path:'/',
  hostOnly:true,storeId:'0',session:true,secure:false,httpOnly:false,sameSite:'lax'};
const copy=value=>structuredClone(value);
const deferred=()=>{let resolve,reject;const promise=new Promise((done,fail)=>{resolve=done;reject=fail;});return {resolve,reject,promise};};
function fixture({currentPage=async()=>({status:'available',url:site})}={}){
  let rows=[copy(base)],allow=true;
  const calls=[];
  const cookies={
    getAll:async opts=>{
      calls.push(['getAll',copy(opts)]);
      return opts.partitionKey?[]:rows.filter(row=>!opts.name||row.name===opts.name).map(copy);
    },
    getAllPage:async opts=>({cookies:(await cookies.getAll(opts)).filter(row=>
      !opts.scope||row.domain.replace(/^\./,'')===new URL(opts.url).hostname)}),
    getPartitionKey:async()=>({partitionKey:{topLevelSite:'https://shop.example.com'}}),
    getCurrentStore:async()=>({storeId:'0'}),
    get:async()=>({cookie:{...rows[0],valueRedacted:false}}),
    set:async opts=>{
      calls.push(['set',copy(opts)]);
      rows=rows.filter(item=>item.name!==opts.name);
      rows.push({...base,...opts,domain:base.domain,hostOnly:true});
      return {saved:true,verified:true};
    },
    remove:async opts=>{
      calls.push(['remove',copy(opts)]);
      rows=rows.filter(item=>item.name!==opts.name);
      return {removed:true,verified:true};
    },
    clearSite:async opts=>{
      calls.push(['clearSite',copy(opts)]);
      const scope=opts.scope?'SITE_EXACT_HOST':'EXACT_HOST_HOST_ONLY';
      return opts.preview?{matched:rows.length,excluded:0,scope,previewRef:'12345678-1234-1234-1234-123456789abc'}:
        {preview:false,scope,matched:1,removed:1,remaining:0,excluded:0};
    }
  };
  const browser={cookies,capabilities:{getStatus:async()=>({callableNow:allow,
    reasonCode:allow?undefined:'E_SITE_GRANT_REQUIRED'})},
    clipboard:{writeText:async text=>{calls.push(['copy',text]);return {copied:true};}},
    downloads:{text:async args=>{calls.push(['download',copy(args)]);return {started:true};}}};
  const adapter=createCookieSdkAdapter({getBrowser:()=>browser,
    request:async operation=>operation==='cookieEditor.export.begin'||
      operation==='cookieEditor.clear.begin'?{authorized:true,ref:1}:
      operation==='cookieEditor.export.finish'||operation==='cookieEditor.clear.finish'?
        {closed:true}:currentPage()});
  const snapshots=[],notices=[];
  const controller=createCookieController({adapter,onChange:s=>snapshots.push(s),
    onSuccess:message=>notices.push(message)});
  return {browser,cookies,adapter,controller,calls,snapshots,notices,
    rows:()=>copy(rows),replaceRows:value=>{rows=copy(value)},
    grant:value=>{allow=value}};
}
test('real public SDK adapter/controller load redacts sensitive values',async()=>{
  const f=fixture();await f.controller.load();
  assert.equal(f.controller.snapshot().phase,'ready');
  assert.equal(f.controller.snapshot().rows[0].value,undefined);
  assert.equal(JSON.stringify(f.snapshots).includes('SECRET_FIXTURE'),false);
  assert.equal(f.controller.snapshot().rows[0].valueRedacted,true);
  f.controller.dispose();
});
test('passive metadata sync updates Cookie list without values or writes',async()=>{
  const f=fixture();await f.controller.load();
  f.replaceRows([base,{...base,name:'theme',value:'SENSITIVE_LIVE'}]);
  assert.equal(await f.controller.syncMetadata(),true);
  assert.deepEqual(f.controller.snapshot().rows.map(x=>x.name),['sid','theme']);
  assert.equal(f.controller.snapshot().syncStale,false);
  assert.equal(f.calls.some(([name])=>['set','remove','get'].includes(name)),false);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE|SENSITIVE_LIVE/);
  f.controller.dispose();
});
test('passive sync never overwrites an open draft or a navigation generation',async()=>{
  const f=fixture();await f.controller.load();
  const pending=deferred();
  f.cookies.getAll=async args=>args.partitionKey?[]:pending.promise;
  let mayApply=true;
  const read=f.controller.syncMetadata({canApply:()=>mayApply});
  await Promise.resolve();
  mayApply=false;
  pending.resolve([{...base,name:'external',value:'PRIVATE_NEW_VALUE'}]);
  assert.equal(await read,false);
  assert.deepEqual(f.controller.snapshot().rows.map(row=>row.name),['sid']);
  const next=deferred();
  f.cookies.getAll=async args=>args.partitionKey?[]:next.promise;
  const stale=f.controller.syncMetadata();
  f.controller.invalidate('网站已切换');
  next.resolve([{...base,name:'stale'}]);
  assert.equal(await stale,false);
  assert.equal(f.controller.snapshot().rows.length,0);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/PRIVATE_NEW_VALUE/);
  f.controller.dispose();
});
test('passive sync failure reports stale status and recovers without a dialog',async()=>{
  const f=fixture();await f.controller.load();
  const original=f.cookies.getAll;let failures=1;
  f.cookies.getAll=async args=>{if(failures-- >0)throw Error('network error');
    return original(args);};
  assert.equal(await f.controller.syncMetadata(),false);
  assert.equal(f.controller.snapshot().syncStale,true);
  assert.equal(await f.controller.syncMetadata(),true);
  assert.equal(f.controller.snapshot().syncStale,false);
  assert.equal(f.calls.some(([name])=>name==='set'||name==='remove'),false);
  f.controller.dispose();
});
test('metadata sync started before a failed write cannot publish late rows or errors',async()=>{
  for(const outcome of ['rows','error']){
    const f=fixture();await f.controller.load();
    const id=f.controller.snapshot().rows[0].id,epoch=f.controller.snapshot().epoch;
    const pending=deferred(),started=deferred(),original=f.cookies.getAll;
    f.cookies.getAll=async()=>{started.resolve();return pending.promise;};
    const syncing=f.controller.syncMetadata();await started.promise;
    f.cookies.getAll=original;
    f.cookies.set=async opts=>{
      f.calls.push(['set',copy(opts)]);
      throw Object.assign(Error('PRIVATE_WRITE'),{code:'E_OUTCOME_UNKNOWN'});
    };
    assert.equal(await f.controller.save({...base,value:'PRIVATE_DRAFT'},{originalId:id}),false);
    assert.equal(f.controller.snapshot().epoch,epoch);
    assert.equal(f.controller.snapshot().busy,false);
    const message=f.controller.snapshot().message;
    assert.match(message,/不要自动重试/);
    if(outcome==='rows')pending.resolve([{...base,name:'obsolete',value:'PRIVATE_STALE'}]);
    else pending.reject(Error('PRIVATE_SYNC_ERROR'));
    assert.equal(await syncing,false);
    assert.deepEqual(f.controller.snapshot().rows.map(row=>row.name),['sid']);
    assert.equal(f.controller.snapshot().syncStale,false);
    assert.equal(f.controller.snapshot().message,message);
    assert.equal(f.calls.filter(([name])=>name==='set').length,1);
    assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE|PRIVATE_/);
    f.controller.dispose();
  }
});
test('accepted metadata refresh retires pending values even when metadata is unchanged',async()=>{
  for(const httpOnly of [false,true]){
    const f=fixture();await f.controller.load();
    const id=f.controller.snapshot().rows[0].id,pending=deferred(),started=deferred();
    f.cookies.get=async()=>{started.resolve();return pending.promise;};
    const reading=f.controller.readValue(id);await started.promise;
    const refreshed={...base,httpOnly,value:'PRIVATE_CURRENT_VALUE'};
    f.replaceRows([refreshed]);
    assert.equal(await f.controller.syncMetadata(),true);
    pending.resolve({cookie:{...base,value:'PRIVATE_OLD_VALUE',valueRedacted:false}});
    assert.equal(await reading,null);
    assert.equal(f.controller.snapshot().rows[0].httpOnly,httpOnly);
    assert.equal(f.controller.snapshot().message,'');
    f.cookies.get=async()=>({cookie:{...refreshed,valueRedacted:false}});
    assert.equal(await f.controller.readValue(id),'PRIVATE_CURRENT_VALUE');
    assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE|PRIVATE_/);
    f.controller.dispose();
  }
});
test('passive sync revocation clears scope and previews even if a draft blocks applying rows',async()=>{
  for(const code of ['E_GRANT_REVOKED','E_SITE_PERMISSION_REVOKED','E_TOOL_CHANGED']){
    const f=fixture();await f.controller.load();
    const source='fresh=PRIVATE_IMPORT';
    await f.controller.previewImport(source);
    await f.controller.previewClear();
    const epoch=f.controller.snapshot().epoch,pending=deferred(),started=deferred();
    const original=f.cookies.getAll;let canApply=true;
    f.cookies.getAll=async()=>{started.resolve();return pending.promise;};
    const syncing=f.controller.syncMetadata({canApply:()=>canApply});await started.promise;
    canApply=false;
    pending.reject(Object.assign(Error('PRIVATE_REVOCATION'),{code}));
    assert.equal(await syncing,false);
    const snapshot=f.controller.snapshot();
    assert.ok(snapshot.epoch>epoch);
    assert.equal(snapshot.target,null);
    assert.deepEqual(snapshot.rows,[]);
    assert.equal(snapshot.syncStale,false);
    f.cookies.getAll=original;
    await f.controller.load();
    assert.equal(await f.controller.executeImport(source),false);
    assert.equal(await f.controller.executeClear(),false);
    assert.equal(f.calls.some(([name])=>name==='set'||name==='remove'),false);
    assert.doesNotMatch(JSON.stringify(f.snapshots),/PRIVATE_/);
    f.controller.dispose();
  }
});
test('revocation from a retired metadata sync stops a concurrent save preflight',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id;
  const pending=deferred(),started=deferred(),preflight=deferred(),checking=deferred();
  f.cookies.getAll=async()=>{started.resolve();return pending.promise;};
  const syncing=f.controller.syncMetadata();await started.promise;
  f.cookies.getAll=async()=>{checking.resolve();return preflight.promise;};
  const saving=f.controller.save({...base,value:'PRIVATE_DRAFT'},{originalId:id});
  await checking.promise;
  pending.reject(Object.assign(Error('PRIVATE_REVOCATION'),{code:'E_GRANT_REVOKED'}));
  assert.equal(await syncing,false);
  preflight.resolve([copy(base)]);
  assert.equal(await saving,false);
  assert.equal(f.controller.snapshot().target,null);
  assert.equal(f.calls.some(([name])=>name==='set'),false);
  f.controller.dispose();
});
test('an old sync finally cannot release a newer pending sync after navigation',async()=>{
  const f=fixture();await f.controller.load();
  const old=deferred(),oldStarted=deferred(),original=f.cookies.getAll;
  f.cookies.getAll=async()=>{oldStarted.resolve();return old.promise;};
  const oldSync=f.controller.syncMetadata();await oldStarted.promise;
  f.controller.invalidate('网站已切换');
  f.cookies.getAll=original;
  await f.controller.load();
  const fresh=deferred(),freshStarted=deferred();let reads=0;
  f.cookies.getAll=async args=>{
    if(args.partitionKey)return [];
    reads++;freshStarted.resolve();return fresh.promise;
  };
  const freshSync=f.controller.syncMetadata();await freshStarted.promise;
  old.resolve([{...base,name:'obsolete'}]);
  assert.equal(await oldSync,false);
  assert.equal(await f.controller.syncMetadata(),false);
  assert.equal(reads,1);
  fresh.resolve([{...base,name:'current',value:'PRIVATE_CURRENT'}]);
  assert.equal(await freshSync,true);
  assert.deepEqual(f.controller.snapshot().rows.map(row=>row.name),['current']);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE|PRIVATE_/);
  f.controller.dispose();
});
test('save verifies receipt and rename writes before deleting old identity',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id;
  assert.equal(await f.controller.save({...base,name:'new-sid',value:'NEW_SECRET'},
    {originalId:id}),true);
  assert.deepEqual(f.calls.filter(c=>c[0]==='set'||c[0]==='remove').map(c=>c[0]),['set','remove']);
  assert.deepEqual(f.rows().map(x=>x.name),['new-sid']);
  assert.equal(JSON.stringify(f.snapshots).includes('NEW_SECRET'),false);
  f.controller.dispose();
});
test('failed rename removal reports uncertainty without replay',async()=>{
  const f=fixture();await f.controller.load();
  f.cookies.remove=async()=>{throw Object.assign(Error('SECRET_FIXTURE'),{code:'E_OUTCOME_UNKNOWN'});};
  const id=f.controller.snapshot().rows[0].id;
  assert.equal(await f.controller.save({...base,name:'renamed'},{originalId:id}),false);
  assert.equal(f.controller.snapshot().messageType,'error');
  assert.match(f.controller.snapshot().message,/两条可能并存/);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE/);
  f.controller.dispose();
});
test('unknown native write must never automatically retry',async()=>{
  const f=fixture();await f.controller.load();
  let writes=0;
  f.cookies.set=async()=>{writes++;throw Object.assign(Error('PRIVATE'),{code:'E_OUTCOME_UNKNOWN'});};
  assert.equal(await f.controller.save({...base,name:'new'}),false);
  assert.equal(writes,1);
  assert.match(f.controller.snapshot().message,/不要自动重试/);
  f.controller.dispose();
});
test('R5.30.3 navigation during list loading cancels the read without an unknown-write warning',async()=>{
  const f=fixture(),pending=deferred(),started=deferred();
  const original=f.cookies.getAll;
  f.cookies.getAll=async()=>{started.resolve();return pending.promise;};
  const reading=f.controller.load();await started.promise;
  f.controller.invalidate('当前网站已切换，旧数据已清除。');
  assert.equal(f.controller.snapshot().messageType,'info');
  assert.doesNotMatch(f.controller.snapshot().message,/未知|重试/);
  pending.resolve([base]);await reading;
  assert.equal(f.controller.snapshot().rows.length,0);
  f.cookies.getAll=original;await f.controller.load();
  assert.equal(f.controller.snapshot().phase,'ready');
  assert.equal(f.calls.some(([name])=>['set','remove','copy','download'].includes(name)),false);
  f.controller.dispose();
});
test('R5.30.3 navigation during save preflight never claims or replays a write',async()=>{
  const f=fixture();await f.controller.load();
  const pending=deferred(),started=deferred();
  f.cookies.getAll=async()=>{started.resolve();return pending.promise;};
  const saving=f.controller.save({...base,value:'NEW'},{originalId:f.controller.snapshot().rows[0].id});
  await started.promise;f.controller.invalidate('网站已切换');
  assert.equal(f.controller.snapshot().messageType,'info');
  assert.doesNotMatch(f.controller.snapshot().message,/未知|重试/);
  pending.resolve([base]);assert.equal(await saving,false);
  assert.equal(f.calls.some(([name])=>name==='set'),false);
  f.controller.dispose();
});
test('R5.30.3 only a dispatched Cookie write waits for its original receipt',async()=>{
  const f=fixture();await f.controller.load();
  const pending=deferred(),started=deferred();let writes=0;
  f.cookies.set=async()=>{writes++;started.resolve();return pending.promise;};
  const saving=f.controller.save({...base,name:'new'});
  await started.promise;f.controller.invalidate('网站已切换');
  assert.equal(f.controller.snapshot().settlingPrevious,true);
  assert.deepEqual(f.controller.snapshot().unknownEffects,[]);
  f.controller.invalidate('授权状态再次更新');
  assert.equal(f.controller.snapshot().settlingPrevious,true);
  pending.resolve({saved:true,verified:true});assert.equal(await saving,true);
  assert.equal(writes,1);
  await f.controller.load();
  assert.equal(f.controller.snapshot().phase,'ready');
  assert.equal(f.controller.snapshot().message,'');
  assert.equal(f.controller.snapshot().previousReceipt.type,'success');
  f.controller.dispose();
});
test('R5.30.3 export invalidation distinguishes sensitive reads from a dispatched sink',async()=>{
  for(const dispatched of [false,true]){
    const f=fixture();await f.controller.load();
    const pending=deferred(),started=deferred();let copies=0;
    if(dispatched)f.browser.clipboard.writeText=async()=>{
      copies++;started.resolve();return pending.promise;
    };
    else f.cookies.getAll=async()=>{started.resolve();return pending.promise;};
    const exporting=f.controller.exportTo({method:'copy',format:'json',metadata:true});await started.promise;
    f.controller.invalidate('网站已切换');
    assert.equal(f.controller.snapshot().settlingPrevious,dispatched);
    pending.resolve(dispatched?{copied:true}:[base]);
    assert.equal(await exporting,dispatched);
    assert.equal(f.controller.snapshot().previousReceipt?.type,dispatched?'success':undefined);
    assert.equal(copies,dispatched?1:0);
    f.controller.dispose();
  }
});
test('navigation invalidates stale async reads',async()=>{
  const f=fixture();await f.controller.load();
  f.controller.invalidate('目标已变');
  assert.equal(f.controller.snapshot().rows.length,0);
  await f.controller.load();
  const pending=deferred();f.cookies.getAll=async()=>pending.promise;
  const read=f.controller.load();await Promise.resolve();await Promise.resolve();
  f.controller.invalidate('撤销授权');
  pending.resolve([{...base,value:'DO_NOT_DISPLAY'}]);await read;
  assert.equal(f.controller.snapshot().rows.length,0);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/DO_NOT_DISPLAY/);
  f.controller.dispose();
});
test('clear preview and execute validate the Host result before declaring success',async()=>{
  const f=fixture();await f.controller.load();
  assert.equal((await f.controller.previewClear()).count,1);
  assert.equal(await f.controller.executeClear(),true);
  assert.equal(f.controller.snapshot().messageType,'success');
  f.controller.dispose();
});
test('clear scope changes replace the plan used for the confirmed operation',async()=>{
  const f=fixture();await f.controller.load();
  await f.controller.previewClear();
  await f.controller.previewClear(false);
  assert.equal(await f.controller.executeClear(),true);
  const calls=f.calls.filter(([name])=>name==='clearSite').map(([,args])=>args);
  assert.equal(calls[0].scope,'site-exact-host');
  assert.equal(calls[1].scope,undefined);
  assert.equal(calls[2].scope,undefined);
  f.controller.dispose();
});
test('clear distinguishes incomplete receipts from cookies recreated after removal',async()=>{
  for(const [removed,remaining,expected] of [[0,0,false],[1,1,true]]){
    const f=fixture();await f.controller.load();
    f.cookies.clearSite=async opts=>opts.preview?
      {matched:1,excluded:0,scope:'SITE_EXACT_HOST',previewRef:'12345678-1234-1234-1234-123456789abc'}:
      {preview:false,scope:'SITE_EXACT_HOST',matched:1,removed,remaining,excluded:0};
    await f.controller.previewClear();
    assert.equal(await f.controller.executeClear(),expected);
    assert.equal(f.controller.snapshot().clearRecovery,null);
    assert.equal(f.controller.snapshot().messageType,expected?'success':'verification');
    if(!expected)assert.match(f.controller.snapshot().message,/仍有 1 条 Cookie/);
    assert.deepEqual(f.notices,expected?['已清理 shop.example.com 的 1 条 Cookie，本次清理范围剩余 1 条。']:[]);
    f.controller.dispose();
  }
});
test('cleanup distinguishes a stale preview or revoked grant from an uncertain native result',async()=>{
  for(const [code,phase,text] of [
    ['E_COOKIE_STALE','ready',/清理尚未执行.*E_COOKIE_STALE/],
    ['E_GRANT_REVOKED','blocked',/授权.*失效/],
    ['E_OUTCOME_UNKNOWN','ready',/仍有 1 条 Cookie/]
  ]){
    const f=fixture();await f.controller.load();
    let attempts=0;
    f.adapter.clearExecute=async()=>{
      attempts++;
      throw Object.assign(Error(code),{code});
    };
    await f.controller.previewClear();
    assert.equal(await f.controller.executeClear(),false);
    assert.equal(f.controller.snapshot().phase,phase);
    assert.match(f.controller.snapshot().message,text);
    assert.equal(f.controller.snapshot().clearRecovery,null);
    assert.equal(f.controller.snapshot().previousReceipt,null);
    assert.deepEqual(f.notices,[]);
    assert.equal(attempts,1);
    f.controller.dispose();
  }
});
test('uncertain clear stays fenced when a read fails or the page, store or partition changes',async()=>{
  let url=site,storeId='0',topLevelSite='https://shop.example.com';
  const f=fixture({currentPage:async()=>({status:'available',url})});
  f.cookies.getCurrentStore=async()=>({storeId});
  f.cookies.getPartitionKey=async()=>({partitionKey:{topLevelSite}});
  let submits=0,previews=0;
  const originalClear=f.adapter.clearPreview;
  f.adapter.clearPreview=(...args)=>{previews++;return originalClear(...args);};
  f.adapter.clearExecute=async()=>{
    submits++;f.replaceRows([]);
    throw Object.assign(Error('PRIVATE'),{code:'E_OUTCOME_UNKNOWN'});
  };
  await f.controller.load();await f.controller.previewClear();
  const read=f.adapter.list;
  f.adapter.list=async()=>{throw Object.assign(Error('PRIVATE'),{code:'E_COOKIE_READ'});};
  assert.equal(await f.controller.executeClear(),false);
  assert.equal(f.controller.snapshot().phase,'error');
  f.controller.acknowledgeUnknown('clear');
  assert.equal(await f.controller.previewClear(),null);
  assert.equal(await f.controller.executeClear(),false);
  assert.deepEqual(f.controller.snapshot().unknownEffects,['clear']);
  f.adapter.list=read;
  url='https://other.example.test/account';
  await f.controller.load();
  assert.ok(f.controller.snapshot().clearRecovery);
  url=site;storeId='1';await f.controller.load();
  assert.ok(f.controller.snapshot().clearRecovery);
  storeId='0';topLevelSite='https://different.example';await f.controller.load();
  assert.ok(f.controller.snapshot().clearRecovery);
  topLevelSite='https://shop.example.com';
  f.adapter.list=async()=>{throw Object.assign(Error('PRIVATE'),{code:'E_GRANT_REVOKED'});};
  await f.controller.retry();
  assert.ok(f.controller.snapshot().clearRecovery);
  assert.equal(f.controller.snapshot().phase,'blocked');
  assert.deepEqual(f.notices,[]);
  f.adapter.list=read;
  assert.equal(await f.controller.retry(),true);
  assert.equal(f.controller.snapshot().clearRecovery,null);
  assert.deepEqual(f.controller.snapshot().unknownEffects,[]);
  assert.deepEqual(f.controller.snapshot().rows,[]);
  assert.match(f.controller.snapshot().message,/已无 Cookie/);
  assert.deepEqual(f.notices,[f.controller.snapshot().message]);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/PRIVATE|已清理/);
  assert.equal(submits,1);assert.equal(previews,1);
  assert.equal(await f.controller.executeClear(),false);
  assert.equal(submits,1);
  f.replaceRows([base]);await f.controller.retry();
  await f.controller.previewClear();
  assert.equal(previews,2);assert.equal(submits,1);
  f.controller.dispose();
});

test('automatic clear readback counts only the selected scope and never infers a removal count',async t=>{
  for(const includeShared of [true,false]){
    const f=fixture();t.after(()=>f.controller.dispose());
    let writes=0;
    await f.controller.load();await f.controller.previewClear(includeShared);
    const retained=[{...base,name:'domain',hostOnly:false,domain:'.shop.example.com'},
      {...base,name:'partition',partitionKey:{topLevelSite:'https://shop.example.com'}}];
    f.adapter.clearExecute=async()=>{
      writes++;
      f.cookies.getAll=async args=>{
        assert.equal(args.includeValues,undefined);
        return retained.filter(row=>Boolean(row.partitionKey)===Boolean(args.partitionKey));
      };
      return null;
    };
    assert.equal(await f.controller.executeClear(),false);
    const state=f.controller.snapshot();
    assert.deepEqual(state.rows.map(r=>r.name),['domain','partition']);
    assert.match(state.message,includeShared?/仍有 2 条 Cookie/:/已无 Cookie/);
    assert.equal(f.notices.length,includeShared?0:1);
    assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE|已清理/);
    assert.equal(await f.controller.executeClear(),false);
    assert.equal(writes,1);
  }
});

for(const stage of ['list','target-after'])test('clear settles during '+stage+' of a same-page reload without publishing stale rows',async t=>{
  const f=fixture();t.after(()=>f.controller.dispose());
  const pending=deferred(),started=deferred(),reading=deferred(),stale=deferred();
  await f.controller.load();await f.controller.previewClear();
  f.adapter.clearExecute=async()=>{started.resolve();return pending.promise;};
  const effect=f.controller.executeClear();await started.promise;
  f.controller.invalidate();
  const {list,targetFor}=f.adapter;
  const original=await targetFor();
  if(stage==='list')f.adapter.list=()=>{reading.resolve();return stale.promise;};
  else{
    let calls=0;
    f.adapter.targetFor=()=>{
      if(++calls===1)return original;
      reading.resolve();return stale.promise;
    };
  }
  const reload=f.controller.retry();await reading.promise;
  Object.assign(f.adapter,{list,targetFor});f.replaceRows([]);
  pending.reject(Object.assign(Error('Lost receipt'),{code:'E_OUTCOME_UNKNOWN'}));
  await effect;
  stale.resolve(stage==='list'?[{...base,value:undefined}]:original);await reload;
  assert.deepEqual(f.controller.snapshot().rows,[]);
  assert.equal(f.controller.snapshot().clearRecovery,null);
  assert.equal(f.notices.length,1);
});

test('clear recovery survives the metadata backoff without resubmitting the write',async t=>{
  t.mock.timers.enable({apis:['Date','setTimeout']});
  const f=fixture();t.after(()=>f.controller.dispose());
  let writes=0,readAttempts=0;
  f.adapter.clearExecute=async()=>{
    writes++;f.replaceRows([]);throw Object.assign(Error('Lost receipt'),{code:'E_OUTCOME_UNKNOWN'});
  };
  await f.controller.load();await f.controller.previewClear();
  const originalList=f.adapter.list,limited=deferred();
  f.adapter.list=async(...args)=>{
    if(++readAttempts===1){limited.resolve();throw Object.assign(Error('Wait'),{code:'E_RATE_LIMIT'});}
    return originalList(...args);
  };
  const verification=f.controller.executeClear();await limited.promise;await Promise.resolve();
  assert.ok(f.controller.snapshot().busy&&f.controller.snapshot().clearRecovery);
  assert.equal(await f.controller.previewClear(),null);
  t.mock.timers.tick(60000);
  assert.equal(await verification,false,'a list read does not create a removal receipt');
  assert.equal(f.controller.snapshot().clearRecovery,null);
  assert.match(f.controller.snapshot().message,/已无 Cookie/);
  assert.equal(readAttempts,2);assert.equal(writes,1);
});

test('navigation after clear dispatch retains only one recovery record for the original site',async()=>{
  let url=site;
  const f=fixture({currentPage:async()=>({status:'available',url})});
  const pending=deferred(),started=deferred();
  f.adapter.clearExecute=async()=>{started.resolve();return pending.promise;};
  await f.controller.load();await f.controller.previewClear();
  const receipt=f.controller.executeClear();await started.promise;
  url='https://other.example.test/';
  f.controller.invalidate('网页已改变');await f.controller.load();
  pending.reject(Object.assign(Error('PRIVATE'),{code:'E_OUTCOME_UNKNOWN'}));
  assert.equal(await receipt,false);
  const state=f.controller.snapshot();
  assert.deepEqual(state.clearRecovery,{hostname:'shop.example.com'});
  assert.equal(state.previousReceipt,null);
  assert.equal(state.message,'');
  assert.deepEqual(f.notices,[]);
  f.controller.dispose();
});
test('bulk import preflight and native partial failure never replay writes',async()=>{
  const f=fixture();await f.controller.load();
  let calls=0;f.cookies.setMany=async({cookies})=>{
    calls++;assert.equal(cookies.length,2);
    return {saved:1,verified:1,stopped:true,results:[
      {index:0,saved:true,verified:true},
      {index:1,saved:false,verified:false,code:'E_OUTCOME_UNKNOWN'}
    ]};
  };
  const source='new1=A; new2=B';
  const plan=await f.controller.previewImport(source);
  assert.equal(plan.accepted,2);
  assert.equal(plan.issueCount,0);
  assert.equal(await f.controller.executeImport(source),false);
  assert.equal(calls,1);
  const {status,confirmed,total}=f.controller.snapshot().importResult;
  assert.deepEqual({status,confirmed,total},{status:'unknown',confirmed:1,total:2});
  assert.equal(await f.controller.executeImport(source),false);
  assert.equal(calls,1,'unknown native effects must never trigger a second batch');
  f.controller.dispose();
});

test('R5.25 known denial before any native write is not mislabeled UNKNOWN',async()=>{
  const f=fixture();await f.controller.load();
  let calls=0;
  f.cookies.setMany=async()=>{
    calls++;return {saved:0,verified:0,stopped:true,results:[
      {index:0,saved:false,verified:false,code:'E_COOKIE_CONFLICT'}
    ]};
  };
  const source='known=A; later=B';
  assert.equal((await f.controller.previewImport(source)).accepted,2);
  assert.equal(await f.controller.executeImport(source),false);
  const outcome=f.controller.snapshot();
  const {status,confirmed,unknown,code}=outcome.importResult;
  assert.deepEqual({status,confirmed,unknown,code},{status:'denied',confirmed:0,unknown:0,code:'E_COOKIE_CONFLICT'});
  assert.equal(await f.controller.executeImport(source),false);
  assert.equal(calls,1,'a denied operation is not automatically replayed');
  f.controller.dispose();
});

test('R5.25 contradictory trusted batch counters fail closed instead of claiming success',async()=>{
  const f=fixture();await f.controller.load();
  f.cookies.setMany=async()=>({saved:2,verified:2,results:[
    {index:0,saved:true,verified:true}
  ]});
  const source='single=A';
  await f.controller.previewImport(source);
  assert.equal(await f.controller.executeImport(source),false);
  assert.equal(f.controller.snapshot().importOutcome,'unknown');
  assert.notEqual(f.controller.snapshot().messageType,'success');
  f.controller.dispose();
});

test('import skips existing cookie slots by default, with a separately approved overwrite plan',async()=>{
  const f=fixture();await f.controller.load();
  const source='sid=REPLACEMENT; fresh=ADDED';
  const safe=await f.controller.previewImport(source);
  assert.equal(safe.created,1);
  assert.equal(safe.replaced,1);
  assert.equal(safe.accepted,1);
  assert.equal(safe.skipped,1);
  assert.equal(await f.controller.executeImport(source,'auto',true),false);
  assert.equal(f.calls.some(([name])=>name==='set'),false);
  const preview=await f.controller.previewImport(source);
  assert.equal(preview.accepted,1);
  assert.equal(await f.controller.executeImport(source),true);
  assert.equal(f.calls.filter(([name])=>name==='set').length,1);
  assert.equal(f.rows().find(row=>row.name==='sid').value,'SECRET_FIXTURE');
  const approved=await f.controller.previewImport(source,'auto',true);
  assert.equal(approved.replaced,2);
  assert.equal(approved.accepted,2);
  assert.equal(await f.controller.executeImport(source,'auto',true),true);
  assert.equal(f.rows().find(row=>row.name==='sid').value,'REPLACEMENT');
  f.controller.dispose();
});

test('discarded import preflight never writes a stale secret plan',async()=>{
  const f=fixture();await f.controller.load();
  const result=await f.controller.previewImport('temporary=SECRET_NOT_FOR_UI');
  assert.equal(result.accepted,1);
  f.controller.discardImport();
  let writes=0;f.cookies.set=async()=>{writes++;return {saved:true,verified:true};};
  assert.equal(await f.controller.executeImport('temporary=SECRET_NOT_FOR_UI'),false);
  assert.equal(writes,0);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_NOT_FOR_UI/);
  f.controller.dispose();
});

test('import preflight publishes statuses and safe reasons only, never values',async()=>{
  const f=fixture();await f.controller.load();
  const source=JSON.stringify([{name:'bad',value:'SENSITIVE_INPUT',expirationDate:1,session:false},
    {name:'valid',value:'OTHER_SENSITIVE',session:true}]);
  const plan=await f.controller.previewImport(source,'json');
  assert.equal(plan.accepted,1);
  assert.equal(plan.issueCount,1);
  assert.equal(plan.issues[0].status,'expired');
  assert.doesNotMatch(JSON.stringify(plan),/SENSITIVE_INPUT|OTHER_SENSITIVE/);
  f.controller.dispose();
});

test('editing import text during async preflight invalidates old plan without writes',async()=>{
  const f=fixture();await f.controller.load();
  const pending=deferred();
  f.cookies.getCurrentStore=async()=>pending.promise;
  const preview=f.controller.previewImport('before=STALE_SECRET');
  await Promise.resolve();await Promise.resolve();
  f.controller.discardImport();
  pending.resolve({storeId:'0'});
  assert.equal(await preview,null);
  assert.equal(await f.controller.executeImport('before=STALE_SECRET'),false);
  assert.equal(f.calls.some(([name])=>name==='set'),false);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/STALE_SECRET/);
  f.controller.dispose();
});

test('R5.15 preserving an unedited Cookie value is not an empty write',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id;
  const input={...base,secure:true,value:''};
  assert.equal(await f.controller.save(input,{originalId:id,valueEdited:false}),true);
  assert.equal(f.rows()[0].value,'SECRET_FIXTURE');
  assert.equal(f.rows()[0].secure,true);
  assert.equal(f.calls.filter(([kind])=>kind==='set').length,1);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE/);
  f.controller.dispose();
});

test('R5.15 no value grant refuses implicit blank overwrite but permits explicit empty',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id;
  f.cookies.get=async()=>({cookie:{...base,valueRedacted:true}});
  assert.equal(await f.controller.readValue(id),null);
  assert.equal(await f.controller.save({...base,secure:true,value:''},
    {originalId:id,valueEdited:false}),false);
  assert.equal(f.calls.filter(([kind])=>kind==='set').length,0);
  assert.equal(f.rows()[0].value,'SECRET_FIXTURE');
  assert.equal(await f.controller.save({...base,value:''},
    {originalId:id,valueEdited:true}),true);
  assert.equal(f.rows()[0].value,'');
  f.controller.dispose();
});

test('R5.20 preserving a withheld value accepts an omitted draft value',async()=>{
  const f=fixture();await f.controller.load();
  const {value,...draft}=base;
  const id=f.controller.snapshot().rows[0].id;
  assert.equal(await f.controller.save({...draft,secure:true},
    {originalId:id,valueEdited:false}),true);
  assert.equal(f.rows()[0].value,value);
  assert.equal(f.rows()[0].secure,true);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE/);
  f.controller.dispose();
});

test('R5.20 value reads cannot complete into an editor during a pending write',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id;
  const valueRead=deferred(),write=deferred();
  f.cookies.get=async()=>valueRead.promise;
  f.cookies.set=async()=>write.promise;
  const reading=f.controller.readValue(id);
  const saving=f.controller.save({...base,value:'EDITED'},{originalId:id});
  valueRead.resolve({cookie:{...base,valueRedacted:false}});
  assert.equal(await reading,null);
  write.resolve({saved:false,verified:false});
  assert.equal(await saving,false);
  f.controller.dispose();
});

test('R5.20 a dismissed in-flight clear preview never becomes executable',async()=>{
  const f=fixture();await f.controller.load();
  const pending=deferred();let clears=0;
  f.cookies.clearSite=async opts=>{if(opts.preview)return pending.promise;clears++;};
  const preview=f.controller.previewClear();
  f.controller.discardClear();
  pending.resolve({matched:1,excluded:0,scope:'SITE_EXACT_HOST',previewRef:'12345678-1234-1234-1234-123456789abc'});
  assert.equal(await preview,null);
  assert.equal(await f.controller.executeClear(),false);
  assert.equal(clears,0);
  f.controller.dispose();
});

test('R5.20 batched imports preserve the no-overwrite decision at native write time',async()=>{
  const f=fixture();await f.controller.load();
  const batches=[];
  f.cookies.setMany=async opts=>{
    batches.push(copy(opts));
    return {results:opts.cookies.map((_,index)=>({index,saved:true,verified:true}))};
  };
  await f.controller.previewImport('fresh=PRIVATE');
  assert.equal(await f.controller.executeImport('fresh=PRIVATE'),true);
  assert.equal(batches[0].cookies[0].ifAbsent,true);
  await f.controller.previewImport('fresh=PRIVATE','auto',true);
  assert.equal(await f.controller.executeImport('fresh=PRIVATE','auto',true),true);
  assert.equal(batches[1].cookies[0].ifAbsent,undefined);
  f.controller.dispose();
});

test('R5.20 import preflight recognizes a native slot across host-only representations',async()=>{
  const f=fixture();await f.controller.load();
  const source=JSON.stringify([{...base,domain:'.shop.example.com',hostOnly:false}]);
  const plan=await f.controller.previewImport(source,'json');
  assert.equal(plan.replaced,1);
  assert.equal(plan.accepted,0);
  assert.equal(await f.controller.executeImport(source,'json'),false);
  assert.equal(f.calls.some(([name])=>name==='set'),false);
  f.controller.dispose();
});

test('R5.20 consumers cannot mutate the Controller target or partition identity',async()=>{
  const f=fixture();
  const partitionKey={topLevelSite:'https://shop.example.com'};
  f.cookies.getAll=async opts=>opts.partitionKey?[{...base,partitionKey}]:[];
  await f.controller.load();
  const snapshot=f.controller.snapshot(),id=snapshot.rows[0].id;
  snapshot.target.url='https://evil.example/';
  snapshot.rows[0].partitionKey.topLevelSite='https://evil.example';
  f.controller.getRow(id).partitionKey.topLevelSite='https://another.example';
  assert.equal(f.controller.snapshot().target.url,site);
  assert.equal(f.controller.snapshot().rows[0].partitionKey.topLevelSite,
    'https://shop.example.com');
  f.controller.dispose();
});

test('R5.20 failed saves retain caller drafts and do not consume list identity',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id,draft={...base,name:'renamed',value:'DRAFT_SECRET'};
  const before=copy(draft);
  f.cookies.set=async()=>{throw Object.assign(Error('DRAFT_SECRET'),{code:'E_CANCELLED'});};
  assert.equal(await f.controller.save(draft,{originalId:id}),false);
  assert.deepEqual(draft,before);
  assert.equal(f.controller.getRow(id).name,base.name);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/DRAFT_SECRET/);
  assert.equal(f.calls.some(([name])=>name==='remove'),false);
  f.controller.dispose();
});

test('R5.20 revocation during export prevents both sensitive sinks',async()=>{
  for(const method of ['copy','download']){
    const f=fixture();await f.controller.load();
    const pending=deferred();f.cookies.getAll=async()=>pending.promise;
    const exporting=f.controller.exportTo({method});
    f.controller.invalidate('撤权');
    pending.resolve([{...base,valueRedacted:false}]);
    assert.equal(await exporting,false);
    assert.equal(f.calls.some(([name])=>name===method),false);
    assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE/);
    f.controller.dispose();
  }
});

test('R5.30.3 unknown copy/download receipts never report success or retry',async()=>{
  for(const method of ['copy','download']){
    const f=fixture();await f.controller.load();let calls=0;
    f.adapter[method]=async()=>{calls++;return undefined;};
    assert.equal(await f.controller.exportTo({metadata:true,method}),false);
    assert.equal(calls,1);
    assert.equal(f.controller.snapshot().messageType,'error');
    assert.match(f.controller.snapshot().message,/核对剪贴板或下载记录/);
    assert.deepEqual(f.controller.snapshot().unknownEffects,[method]);
    f.controller.dispose();
  }
});

test('R5.20 revocation stops an import between native chunks without replay',async()=>{
  const f=fixture();await f.controller.load();
  const source='first=ONE; second=TWO';let writes=0;
  await f.controller.previewImport(source);
  f.cookies.set=async()=>{
    writes++;
    f.controller.invalidate('撤权');
    return {saved:true,verified:true};
  };
  assert.equal(await f.controller.executeImport(source),false);
  assert.equal(writes,1);
  await f.controller.load();
  assert.equal(await f.controller.executeImport(source),false);
  assert.equal(writes,1);
  f.controller.dispose();
});

test('R5.20 confirmed empty values stay distinct from denied values',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id;
  f.cookies.get=async()=>({cookie:{...base,value:'',valueRedacted:false}});
  assert.equal(await f.controller.readValue(id),'');
  f.cookies.get=async()=>({cookie:{...base,value:'',valueRedacted:true}});
  assert.equal(await f.controller.readValue(id),null);
  f.controller.dispose();
});

test('R5.20 explicit replacement overrides a metadata marker without treating omission as empty',async()=>{
  const f=fixture();await f.controller.load();
  const row=f.controller.snapshot().rows[0];
  assert.equal(await f.controller.save({...row,value:''},
    {originalId:row.id,valueEdited:true}),true);
  assert.equal(f.rows()[0].value,'');
  const current=f.controller.snapshot().rows[0];
  assert.equal(await f.controller.save(current,
    {originalId:current.id,valueEdited:true}),false);
  assert.equal(f.calls.filter(([name])=>name==='set').length,1);
  f.controller.dispose();
});

test('R5.20 rename retains exact Store, Partition and Path in both native mutations',async()=>{
  const f=fixture();
  const old={...base,path:'/account',partitionKey:{
    topLevelSite:'https://shop.example.com',hasCrossSiteAncestor:true}};
  f.cookies.getAll=async opts=>opts.partitionKey?[copy(old)]:[];
  f.cookies.get=async()=>({cookie:{...old,valueRedacted:false}});
  await f.controller.load();
  const id=f.controller.snapshot().rows[0].id;
  assert.equal(await f.controller.save({...old,name:'renamed',value:''},
    {originalId:id,valueEdited:false}),true);
  const mutations=f.calls.filter(([name])=>['set','remove'].includes(name));
  assert.deepEqual(mutations.map(([name])=>name),['set','remove']);
  for(const [,opts] of mutations){
    assert.equal(opts.storeId,old.storeId);
    assert.equal(opts.path,old.path);
    assert.deepEqual(opts.partitionKey,old.partitionKey);
  }
  assert.equal(mutations[0][1].ifAbsent,true);
  assert.equal(mutations[0][1].value,base.value);
  assert.equal(mutations[1][1].name,base.name);
  f.controller.dispose();
});

test('R5.20 rename collisions and scope edits never reach native mutations',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id;
  for(const patch of [
    {path:'/other'},{storeId:'1'},{hostOnly:false},
    {partitionKey:{topLevelSite:'https://other.example'}}
  ])assert.equal(await f.controller.save({...base,...patch},{originalId:id}),false);
  f.cookies.getAll=async opts=>opts.partitionKey?[]:[copy(base),{
    ...base,name:'renamed',domain:'.shop.example.com',hostOnly:false
  }];
  assert.equal(await f.controller.save({...base,name:'renamed'},{originalId:id}),false);
  assert.equal(f.calls.some(([name])=>['set','remove'].includes(name)),false);
  f.controller.dispose();
});

test('R5.20 import preflight rejects Store and Partition mismatches before writes',async()=>{
  const f=fixture();await f.controller.load();
  const source=JSON.stringify([
    {...base,name:'store',storeId:'1'},
    {...base,name:'partition',partitionKey:{topLevelSite:'https://other.example'}},
    {...base,name:'ancestor',partitionKey:{topLevelSite:'https://shop.example.com',hasCrossSiteAncestor:true}}
  ]);
  const plan=await f.controller.previewImport(source,'json');
  assert.equal(plan.accepted,0);
  assert.equal(plan.issueCount,3);
  assert.equal(await f.controller.executeImport(source,'json'),false);
  assert.equal(f.calls.some(([name])=>name==='set'),false);
  f.controller.dispose();
});

test('R5.20 a revoked clear plan and an unknown clear receipt are never replayed',async()=>{
  const f=fixture();await f.controller.load();let clears=0;
  await f.controller.previewClear();
  f.controller.invalidate('撤权');await f.controller.load();
  f.cookies.clearSite=async opts=>{
    if(opts.preview)return {matched:1,excluded:0,scope:'SITE_EXACT_HOST',previewRef:'12345678-1234-1234-1234-123456789abc'};
    clears++;throw Object.assign(Error('SECRET_FIXTURE'),{code:'E_OUTCOME_UNKNOWN'});
  };
  assert.equal(await f.controller.executeClear(),false);
  assert.equal(clears,0);
  await f.controller.previewClear();
  assert.equal(await f.controller.executeClear(),false);
  assert.equal(await f.controller.executeClear(),false);
  assert.equal(clears,1);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE/);
  f.controller.dispose();
});

test('R5.20 metadata exports strip values and full exports require explicit value receipts',async()=>{
  const f=fixture();await f.controller.load();
  assert.equal(await f.controller.exportTo({metadata:true,method:'copy'}),true);
  const metadata=JSON.parse(f.calls.find(([name])=>name==='copy')[1]);
  assert.equal(metadata.restoreSupported,false);
  assert.equal('value' in metadata.cookies[0],false);
  assert.equal(await f.controller.exportTo({method:'download'}),false);
  assert.equal(f.calls.some(([name])=>name==='download'),false);
  f.cookies.getAll=async opts=>opts.partitionKey?[]:[{...base,valueRedacted:false}];
  assert.equal(await f.controller.exportTo({method:'download'}),true);
  assert.equal(f.calls.find(([name])=>name==='download')[1].text.includes(base.value),true);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE/);
  f.controller.dispose();
});

test('JSON, Header and metadata exports deliver once through the authorized SDK sinks',async()=>{
  for(const method of ['copy','download']){
    for(const options of [{metadata:true},{format:'json'},{format:'header'}]){
      const f=fixture();await f.controller.load();
      f.cookies.getAll=async opts=>opts.partitionKey?[]:[{...base,valueRedacted:false}];
      assert.equal(await f.controller.exportTo({...options,method}),true);
      assert.equal(f.calls.filter(([name])=>name===method).length,1);
      const delivered=f.calls.find(([name])=>name===method)[1];
      const text=method==='copy'?delivered:delivered.text;
      assert.equal(text.includes(base.value),options.metadata!==true);
      assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE/);
      f.controller.dispose();
    }
  }
});

test('a target change while the export intent is rejected never reaches a sink',async()=>{
  const f=fixture();await f.controller.load();
  const pending=deferred();f.adapter.beginExportIntent=()=>pending.promise;
  const exporting=f.controller.exportTo({metadata:true,method:'copy'});
  f.controller.invalidate('网站已切换');
  pending.reject(Object.assign(Error('shortcut unavailable'),{code:'E_TOOL_RUNTIME_UNAVAILABLE'}));
  assert.equal(await exporting,false);
  assert.equal(f.calls.some(([name])=>name==='copy'||name==='download'),false);
  f.controller.dispose();
});

test('stale installation, lost grants and missing clicks stop export with actionable feedback',async()=>{
  for(const code of ['E_TOOL_RUNTIME_UNAVAILABLE','E_SITE_GRANT_REQUIRED','E_DOCUMENT_CHANGED','E_USER_GESTURE_REQUIRED','E_TOOL_CHANGED']){
    const f=fixture();await f.controller.load();
    const reads=f.calls.length;
    f.adapter.beginExportIntent=async()=>{throw Object.assign(Error('PRIVATE_ERROR_TEXT'),{code});};
    assert.equal(await f.controller.exportTo({metadata:true,method:'copy'}),false);
    assert.equal(f.calls.some(([name])=>name==='copy'||name==='download'),false);
    assert.equal(f.calls.length,reads,'rejected intent cannot read Cookie values');
    if(code==='E_USER_GESTURE_REQUIRED')assert.match(f.controller.snapshot().message,/重新点击复制或下载/);
    if(code==='E_TOOL_RUNTIME_UNAVAILABLE')assert.match(f.controller.snapshot().message,/审阅更新 Cookie Editor/);
    assert.doesNotMatch(JSON.stringify(f.snapshots),/PRIVATE_ERROR_TEXT|SECRET_FIXTURE/);
    f.controller.dispose();
  }
  const f=fixture();await f.controller.load();
  f.adapter.beginExportIntent=async()=>undefined;
  assert.equal(await f.controller.exportTo({metadata:true,method:'copy'}),false);
  assert.equal(f.calls.some(([name])=>name==='copy'),false);
  f.controller.dispose();
});

test('export rejection and unknown outcomes are never replayed and explain the next action',async()=>{
  for(const code of ['E_CANCELLED','E_OUTCOME_UNKNOWN']){
    const f=fixture();await f.controller.load();let calls=0;
    f.adapter.download=async()=>{calls++;throw Object.assign(Error(code),{code});};
    assert.equal(await f.controller.exportTo({metadata:true,method:'download'}),false);
    assert.equal(calls,1);
    assert.match(f.controller.snapshot().message,code==='E_CANCELLED'?/已取消/:/核对剪贴板或下载记录/);
    assert.deepEqual(f.controller.snapshot().unknownEffects,code==='E_CANCELLED'?[]:['download']);
    f.controller.dispose();
  }
});

test('R5.20 a revoked SDK receipt invalidates both preflights without waiting for a UI event',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id,source='fresh=SECRET';
  await f.controller.previewImport(source);
  await f.controller.previewClear();
  const epoch=f.controller.snapshot().epoch;
  f.cookies.get=async()=>{throw Object.assign(Error('PRIVATE'),{code:'E_GRANT_REVOKED'});};
  assert.equal(await f.controller.readValue(id),null);
  assert.ok(f.controller.snapshot().epoch>epoch);
  assert.equal(f.controller.snapshot().target,null);
  await f.controller.load();
  assert.equal(await f.controller.executeImport(source),false);
  assert.equal(await f.controller.executeClear(),false);
  assert.equal(f.calls.some(([name])=>name==='set'),false);
  f.controller.dispose();
});

test('R5.20 dismissed preflight errors do not replace the current status',async()=>{
  for(const kind of ['import','clear']){
    const f=fixture();await f.controller.load();
    const pending=deferred();
    if(kind==='import')f.cookies.getCurrentStore=async()=>pending.promise;
    else f.cookies.clearSite=async()=>pending.promise;
    const reading=kind==='import'?f.controller.previewImport('fresh=PRIVATE'):
      f.controller.previewClear();
    if(kind==='import')f.controller.discardImport();else f.controller.discardClear();
    const message=f.controller.snapshot().message;
    pending.reject(Object.assign(Error('PRIVATE'),{code:'E_SCHEMA'}));
    assert.equal(await reading,null);
    assert.equal(f.controller.snapshot().message,message);
    f.controller.dispose();
  }
});

test('R5.20 revocation from a pending value read stops a concurrent save preflight',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id,value=deferred(),preflight=deferred();
  f.cookies.get=async()=>value.promise;
  f.cookies.getAll=async()=>preflight.promise;
  const reading=f.controller.readValue(id);
  const saving=f.controller.save({...base,value:'DRAFT'},{originalId:id});
  value.reject(Object.assign(Error('PRIVATE'),{code:'E_GRANT_REVOKED'}));
  assert.equal(await reading,null);
  preflight.resolve([copy(base)]);
  assert.equal(await saving,false);
  assert.equal(f.calls.some(([name])=>name==='set'),false);
  assert.equal(f.controller.snapshot().target,null);
  f.controller.dispose();
});

test('R5.20 batched revocation receipts retire the epoch and cannot replay an import',async()=>{
  const f=fixture();await f.controller.load();let writes=0;
  f.cookies.setMany=async()=>{
    writes++;return {stopped:true,results:[{index:0,saved:false,verified:false,code:'E_GRANT_REVOKED'}]};
  };
  await f.controller.previewImport('fresh=PRIVATE');
  assert.equal(await f.controller.executeImport('fresh=PRIVATE'),false);
  assert.equal(f.controller.snapshot().target,null);
  await f.controller.load();
  assert.equal(await f.controller.executeImport('fresh=PRIVATE'),false);
  assert.equal(writes,1);
  f.controller.dispose();
});

test('verified import prefix stays visible after revocation retires the Cookie list',async()=>{
  for(const code of ['E_GRANT_REVOKED','E_SITE_GRANT_REQUIRED']){
    const f=fixture();await f.controller.load();let writes=0;
    const source='fresh=PRIVATE_FIRST; next=PRIVATE_SECOND; later=PRIVATE_THIRD';
    f.cookies.setMany=async()=>{
      writes++;return {saved:1,verified:1,stopped:true,results:[
        {index:0,saved:true,verified:true},{index:1,saved:false,verified:false,code}
      ]};
    };
    assert.equal((await f.controller.previewImport(source)).accepted,3);
    assert.equal(await f.controller.executeImport(source),false);
    const {phase,problem,target,rows,importResult,unknownEffects}=f.controller.snapshot();
    assert.equal(phase,'blocked');assert.equal(problem,code);assert.equal(target,null);
    assert.deepEqual(rows,[]);assert.deepEqual(unknownEffects,[]);
    assert.equal(importResult.status,'partial');assert.equal(importResult.confirmed,1);assert.equal(importResult.total,3);
    assert.doesNotMatch(JSON.stringify(importResult),/shop[.]example|fresh|PRIVATE/);
    await f.controller.retry();
    assert.deepEqual(f.controller.snapshot().importResult,importResult);
    assert.equal(await f.controller.executeImport(source),false);
    assert.equal(writes,1);
    f.controller.dispose();
  }
});

test('unknown delete remains visible across a refresh and requires explicit reconciliation',async()=>{
  const f=fixture();await f.controller.load();let removals=0;
  f.cookies.remove=async()=>{
    removals++;f.replaceRows([]);
    throw Object.assign(Error('PRIVATE_READBACK_FAILURE'),{code:'E_OUTCOME_UNKNOWN'});
  };
  assert.equal(await f.controller.remove(f.controller.snapshot().rows[0].id),false);
  assert.deepEqual(f.controller.snapshot().unknownEffects,['remove']);
  assert.doesNotMatch(f.controller.snapshot().message,/PRIVATE_READBACK_FAILURE/);
  f.controller.invalidate('正在确认网页');
  await f.controller.retry();
  assert.deepEqual(f.controller.snapshot().rows,[]);
  assert.deepEqual(f.controller.snapshot().unknownEffects,['remove']);
  assert.equal(removals,1);
  f.controller.acknowledgeUnknown('remove');
  assert.deepEqual(f.controller.snapshot().unknownEffects,[]);
  f.controller.dispose();
});

test('R5.25 unresolvable current pages show separate reasons without any Cookie read or auto retry',async()=>{
  for(const reasonCode of ['E_NO_ACTIVE_TAB','E_UNSUPPORTED_SCHEME','E_DOCUMENT_UNRESOLVED','E_INCOGNITO']){
    let calls=0;
    const adapter=createCookieSdkAdapter({getBrowser:()=>null,request:async operation=>{
      assert.equal(operation,'currentPage.info');calls++;
      return {status:'unavailable',reasonCode,message:'not available'};
    }});
    const controller=createCookieController({adapter});
    await controller.load();
    const state=controller.snapshot();
    assert.equal(state.phase,'blocked');
    assert.equal(state.problem,reasonCode);
    assert.equal(state.target,null,'unresolvable page never fabricates a target Origin');
    assert.deepEqual(state.rows,[]);
    assert.equal(calls,1,'no retry loop for '+reasonCode);
    controller.dispose();
  }
});
test('current page reason stays bound to its load when an invalidated target reply finishes last',async()=>{
  for(const oldPage of [
    {status:'unavailable',reasonCode:'E_DOCUMENT_UNRESOLVED'},
    {status:'available',url:site}
  ]){
    const pending=[];
    const adapter=createCookieSdkAdapter({getBrowser:()=>assert.fail('blocked pages must not read Cookies'),
      request:operation=>{
        assert.equal(operation,'currentPage.info');
        const read=deferred();pending.push(read);return read.promise;
      }});
    const controller=createCookieController({adapter});
    try{
      const oldLoad=controller.load();
      controller.invalidate('当前网页已改变');
      const newLoad=controller.load();
      assert.equal(pending.length,2);
      // Resolve both in one turn: the old adapter continuation runs before the
      // new controller continuation consumes its own target/reason result.
      pending[1].resolve({status:'unavailable',reasonCode:'E_UNSUPPORTED_SCHEME'});
      pending[0].resolve(oldPage);
      await Promise.all([oldLoad,newLoad]);
      const state=controller.snapshot();
      assert.equal(state.phase,'blocked');
      assert.equal(state.problem,'E_UNSUPPORTED_SCHEME');
      assert.equal(state.target,null);
      assert.deepEqual(state.rows,[]);
      assert.equal(state.busy,false);
    }finally{controller.dispose();}
  }
});
test('blocked current page reload recovers only the new site and discards a late old Cookie read',async()=>{
  let page={status:'available',url:site},pageReads=0;
  const f=fixture({currentPage:async()=>{pageReads++;return page;}});
  try{
    await f.controller.load();
    assert.equal(f.controller.snapshot().rows[0].domain,'shop.example.com');
    const old=deferred(),started=deferred(),original=f.cookies.getAll;
    f.cookies.getAll=async()=>{started.resolve();return old.promise;};
    const oldLoad=f.controller.load();await started.promise;
    page={status:'unavailable',reasonCode:'E_DOCUMENT_UNRESOLVED'};
    f.controller.invalidate('当前网页已改变');
    const firstNewSnapshot=f.snapshots.length,readsBefore=f.calls.length;
    await f.controller.load();
    assert.equal(f.controller.snapshot().phase,'blocked');
    assert.equal(f.controller.snapshot().problem,'E_DOCUMENT_UNRESOLVED');
    assert.equal(f.controller.snapshot().target,null);
    assert.deepEqual(f.controller.snapshot().rows,[]);
    assert.equal(await f.controller.syncMetadata(),false);
    assert.equal(pageReads,3,'blocked metadata sync never retries currentPage.info');
    assert.equal(f.calls.length,readsBefore,'blocked pages must not read the old Cookie scope');
    const nextSite='https://other.example.net/home';
    page={status:'available',url:nextSite};
    f.replaceRows([{...base,name:'new-site',domain:'other.example.net',value:'PRIVATE_NEW_SITE'}]);
    f.cookies.getAll=original;
    f.cookies.getPartitionKey=async({url})=>({partitionKey:{topLevelSite:new URL(url).origin}});
    await f.controller.load();
    assert.equal(pageReads,4,'recovery requires exactly one explicit current-page load');
    assert.equal(f.controller.snapshot().phase,'ready');
    assert.equal(f.controller.snapshot().target.url,nextSite);
    assert.deepEqual(f.controller.snapshot().rows.map(row=>row.name),['new-site']);
    assert.ok(f.calls.slice(readsBefore).every(([operation,args])=>
      operation==='getAll'&&args.url===nextSite),'recovery reads only the new URL');
    old.resolve([{...base,name:'late-old-site',value:'PRIVATE_OLD_SITE'}]);await oldLoad;
    assert.deepEqual(f.controller.snapshot().rows.map(row=>row.name),['new-site']);
    assert.ok(f.snapshots.slice(firstNewSnapshot).every(state=>
      state.rows.every(row=>row.domain==='other.example.net')));
    assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE|PRIVATE_/);
  }finally{f.controller.dispose();}
});
test('R5.25 Host closure is distinct from a missing Cookie grant',async()=>{
  const adapter=createCookieSdkAdapter({getBrowser:()=>null,request:async()=>{
    throw Object.assign(new Error('Host closed'),{code:'E_HOST_CLOSED'});
  }});
  const controller=createCookieController({adapter});
  await controller.load();
  assert.equal(controller.snapshot().phase,'error');
  assert.equal(controller.snapshot().problem,'E_HOST_CLOSED');
  controller.dispose();
});
test('R5.25 Chrome permission rejection retains its diagnostic reason',async()=>{
  const adapter=createCookieSdkAdapter({getBrowser:()=>({cookies:{
    getAll:async()=>[],getPartitionKey:async()=>({partitionKey:{topLevelSite:'https://shop.example.com'}})
  },capabilities:{
    getStatus:async()=>({callableNow:false,reasonCode:'E_CHROME_PERMISSION_REQUIRED'})
  }}),request:async()=>({status:'available',url:'https://shop.example.com/account'})});
  const controller=createCookieController({adapter});
  await controller.load();
  assert.equal(controller.snapshot().phase,'blocked');
  assert.equal(controller.snapshot().problem,'E_CHROME_PERMISSION_REQUIRED');
  controller.dispose();
});

test('one-consent value failures retain distinct safe diagnostics without requesting a second Values grant',async()=>{
  const cases=[
    ['E_COOKIE_VALUES_REQUIRED',/补全所选范围的管理授权/],
    ['E_COOKIE_VALUES',/敏感值回执未确认/],
    ['E_COOKIE_CONFLICT',/Cookie 已改变或不存在/],
    ['E_COOKIE_STORE',/Store 与当前授权不匹配/],
    ['E_COOKIE_PARTITION',/Partition 与当前授权不匹配/]
  ];
  for(const [code,help] of cases){
    const f=fixture();await f.controller.load();let reads=0;
    const row=f.controller.snapshot().rows[0];
    f.cookies.get=async()=>{reads++;throw Object.assign(Error('PRIVATE_HOST_DETAIL'),{code});};
    assert.equal(await f.controller.readValue(row.id),null);
    const state=f.controller.snapshot();
    assert.match(state.message,new RegExp(code));
    assert.match(state.message,help);
    assert.doesNotMatch(state.message,/独立.*Cookie Value|二次授权|PRIVATE_/);
    assert.equal(reads,1);
    assert.equal(f.calls.some(([name])=>name==='set'||name==='remove'),false);
    assert.doesNotMatch(JSON.stringify(f.snapshots),/PRIVATE_|SECRET_FIXTURE/);
    f.controller.dispose();
  }
});

test('value receipt identity, Store, Partition and redaction failures are rejected separately',async()=>{
  const cases=[
    [null,'E_COOKIE_CONFLICT'],
    [{...base,name:'other'},'E_COOKIE_CONFLICT'],
    [{...base,httpOnly:true},'E_COOKIE_CONFLICT'],
    [{...base,storeId:'foreign'},'E_COOKIE_STORE'],
    [{...base,partitionKey:{topLevelSite:'https://foreign.example'}},'E_COOKIE_PARTITION'],
    [{...base,partitionKey:{topLevelSite:site,hasCrossSiteAncestor:true}},'E_COOKIE_PARTITION'],
    [{...base,valueRedacted:true},'E_COOKIE_VALUES'],
    [{...base,value:undefined},'E_COOKIE_VALUES']
  ];
  for(const [cookie,code] of cases){
    const f=fixture();await f.controller.load();
    const row=f.controller.snapshot().rows[0];
    f.cookies.get=async()=>({cookie:cookie?{valueRedacted:false,...cookie}:null});
    await assert.rejects(()=>f.adapter.readValue(f.controller.snapshot().target,row),{code});
    assert.equal(await f.controller.readValue(row.id),null);
    assert.match(f.controller.snapshot().message,new RegExp(code));
    assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE/);
    f.controller.dispose();
  }
  // Keep the same valid top-level site to test the ancestor fence by itself.
  const f=fixture(),partitionKey={topLevelSite:'https://shop.example.com',hasCrossSiteAncestor:false};
  const partitioned={...base,partitionKey};
  f.cookies.getAll=async opts=>opts.partitionKey?[copy(partitioned)]:[];
  await f.controller.load();
  const row=f.controller.snapshot().rows[0];
  f.cookies.get=async()=>({cookie:{...partitioned,valueRedacted:false,
    partitionKey:{...partitionKey,hasCrossSiteAncestor:true}}});
  await assert.rejects(()=>f.adapter.readValue(f.controller.snapshot().target,row),{code:'E_COOKIE_PARTITION'});
  assert.equal(await f.controller.readValue(row.id),null);
  assert.match(f.controller.snapshot().message,/E_COOKIE_PARTITION/);
  assert.equal(f.calls.some(([name])=>name==='set'||name==='remove'),false);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/SECRET_FIXTURE/);
  f.controller.dispose();
});

test('Chrome permission loss during value read retires sensitive reads and all pending plans',async()=>{
  const f=fixture();await f.controller.load();
  const id=f.controller.snapshot().rows[0].id;
  await f.controller.previewImport('fresh=PRIVATE_IMPORT');
  await f.controller.previewClear();
  const epoch=f.controller.snapshot().epoch;
  f.cookies.get=async()=>{throw Object.assign(Error('PRIVATE_CHROME'),{code:'E_CHROME_PERMISSION_REQUIRED'});};
  assert.equal(await f.controller.readValue(id),null);
  const state=f.controller.snapshot();
  assert.ok(state.epoch>epoch);
  assert.equal(state.phase,'blocked');
  assert.equal(state.problem,'E_CHROME_PERMISSION_REQUIRED');
  assert.equal(state.target,null);
  assert.deepEqual(state.rows,[]);
  assert.match(state.message,/恢复 Chrome 访问/);
  await f.controller.load();
  assert.equal(await f.controller.executeImport('fresh=PRIVATE_IMPORT'),false);
  assert.equal(await f.controller.executeClear(),false);
  assert.equal(f.calls.some(([name])=>name==='set'||name==='remove'),false);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/PRIVATE_|SECRET_FIXTURE/);
  f.controller.dispose();
});

test('save preflight preserves Values and conflict reasons without writing or disclosing the retained value',async()=>{
  for(const code of ['E_COOKIE_VALUES_REQUIRED','E_COOKIE_VALUES','E_COOKIE_STORE','E_COOKIE_PARTITION']){
    const f=fixture();await f.controller.load();
    const row=f.controller.snapshot().rows[0];
    f.cookies.get=async()=>{throw Object.assign(Error('PRIVATE_HOST_DETAIL'),{code});};
    assert.equal(await f.controller.save({...row,httpOnly:true},{originalId:row.id,valueEdited:false}),false);
    assert.match(f.controller.snapshot().message,new RegExp(code));
    assert.doesNotMatch(f.controller.snapshot().message,/独立.*Cookie Value|PRIVATE_/);
    assert.equal(f.calls.some(([name])=>name==='set'||name==='remove'),false);
    f.controller.dispose();
  }
  const f=fixture();await f.controller.load();
  const row=f.controller.snapshot().rows[0];f.replaceRows([]);
  assert.equal(await f.controller.save({...row,value:'PRIVATE_DRAFT'},{originalId:row.id}),false);
  assert.match(f.controller.snapshot().message,/E_COOKIE_CONFLICT/);
  assert.match(f.controller.snapshot().message,/刷新列表/);
  assert.equal(f.calls.some(([name])=>name==='set'||name==='remove'),false);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/PRIVATE_|SECRET_FIXTURE/);
  f.controller.dispose();
});

test('untrusted value error codes and text never enter diagnostics',async()=>{
  const f=fixture();await f.controller.load();
  f.cookies.get=async()=>{throw Object.assign(Error('PRIVATE_HOST_DETAIL'),{code:'PRIVATE_CODE'});};
  assert.equal(await f.controller.readValue(f.controller.snapshot().rows[0].id),null);
  assert.match(f.controller.snapshot().message,/E_COOKIE_VALUES/);
  assert.doesNotMatch(JSON.stringify(f.snapshots),/PRIVATE_|SECRET_FIXTURE/);
  f.controller.dispose();
});
