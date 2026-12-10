import test from 'node:test';
import assert from 'node:assert/strict';
import {createExtensionCenter,SIDEBAR_LAST_EXTENSION_DETAIL_KEY as DETAIL_KEY} from '../../src/ui/extension-center.js';
import {SIDEBAR_TOOL_FORMAT,SIDEBAR_TOOL_FORMAT_V2,SIDEBAR_TOOL_STORE,sidebarToolPackageHash} from '../../src/ui/sidebar-tools/package.js';
import {digest,digestUtf8} from '../../src/platform/protocol.js';
import {MARKET_PROVENANCE_STORE} from '../../src/ui/sidebar-tools/installation.js';
import {SIDEBAR_TOOL_ENABLE_STORE,TOOL_REVOCATION_EPOCHS_STORE} from '../../src/ui/sidebar-tools/lifecycle.js';
import {createExtensionCenterDOM} from '../helpers/extension-center-react-dom.mjs';
import {detailMemoryPreferenceKey} from '../../src/ui/sidebar-extension-detail-memory.js';

const app={format:SIDEBAR_TOOL_FORMAT,id:'quick-notes',title:'快速笔记',description:'记录内容',version:'1.0.0',
  capabilities:['storage.local'],html:'<main>Notes</main>',css:'',js:'void 0;'};
const appDetailRequest={marketId:'opendesk/'+app.id,id:app.id,version:app.version,sha256:await sidebarToolPackageHash(app)};
const page={programId:'reader',manifestHash:'a'.repeat(64),title:'阅读增强',revision:1,
  enabled:true,nativeState:'registered',pageRules:{matches:['https://example.com/*']},
  authorization:{status:'active',generation:1,installationId:'reader-install'}};
const deferred=()=>Promise.withResolvers();
const testLocks=()=>{
  let tail=Promise.resolve();
  return {request(_name,work){const next=tail.then(work);tail=next.catch(()=>{});return next;}};
};
// Model a pointer press on React Aria's label. A bare virtual click needs the
// browser's checkbox default, which linkedom does not implement. Synthetic
// trust is controller evidence, not a native Chrome gesture.
function toggleMemory(f,{keyboard=false,trusted=true}={}){
  const label=f.doc.querySelector('[data-ec-detail-action="detail-memory"]'),input=label.querySelector('input');
  if(input.disabled)return;
  if(keyboard){
    input.dispatch('keydown',{key:' ',code:'Space',isTrusted:trusted});
    input.dispatch('keyup',{key:' ',code:'Space',isTrusted:trusted});
    // linkedom has no checkbox activation default. Model only that default;
    // the real React input/change and trusted-event guards still handle it.
    input.checked=!input.checked;
    input._valueTracker?.setValue(String(!input.checked));
    input.dispatch('click',{button:0,detail:0,isTrusted:trusted});
    return;
  }
  const pointer={button:0,detail:1,pointerId:1,pointerType:'mouse',width:1,height:1,isTrusted:trusted};
  label.dispatch('pointerdown',pointer);
  label.dispatch('pointerup',pointer);
  label.dispatch('click',pointer);
}
const until=async predicate=>{
  for(let i=0;i<100&&!predicate();i++)await new Promise(resolve=>setTimeout(resolve,5));
  assert.ok(predicate(),'independent list source did not render while the other source was pending');
};

function fixture(t,{apps=Promise.resolve([app]),pages=Promise.resolve({installed:[page]}),
  preferences={},readDetail=()=>preferences[DETAIL_KEY],sidePanel=false,checkSidePanel=()=>sidePanel,tab='tools',
  marketApp=false,uninstallApp,uninstallPage,onRequest=null,userScripts=null,locks=testLocks(),installEpoch=null,sidebarTools:customSidebarTools=null,
  enableRecords={},cleanupRecords=null,
  readPreference=key=>preferences[key],writePreference=values=>Object.assign(preferences,values)}={}){
  const previousPointerEvent=globalThis.PointerEvent;
  const previousFocusEvent=globalThis.FocusEvent;
  globalThis.PointerEvent??=globalThis.Event;
  globalThis.FocusEvent??=globalThis.Event;
  t.after(()=>{
    if(previousPointerEvent)globalThis.PointerEvent=previousPointerEvent;else delete globalThis.PointerEvent;
    if(previousFocusEvent)globalThis.FocusEvent=previousFocusEvent;else delete globalThis.FocusEvent;
  });
  const f=createExtensionCenterDOM(t),opened=[],connections=new Set(),calls=[],notices=[],settings=[],changes=new Set();
  f.doc.documentElement.dataset.opendeskTab=tab;
  const api={runtime:{getURL:path=>'chrome-extension://fixture/'+path,getManifest:()=>({permissions:['userScripts']})},
    ...(userScripts?{userScripts}:{}),storage:{
    local:{async get(keys){
      if(keys===DETAIL_KEY||Array.isArray(keys)&&keys.includes(DETAIL_KEY))
        return {[DETAIL_KEY]:await readDetail(),...(Array.isArray(keys)?Object.fromEntries(keys.filter(k=>k!==DETAIL_KEY).map(k=>[k,preferences[k]])):null)};
      if(typeof keys==='string')return {[keys]:await readPreference(keys)};
      if(Array.isArray(keys)&&!keys.includes(SIDEBAR_TOOL_STORE))return Object.fromEntries(keys.map(k=>[k,preferences[k]]));
      if(!Array.isArray(keys)||!keys.includes(SIDEBAR_TOOL_STORE))return {};
      return {[SIDEBAR_TOOL_STORE]:structuredClone(await (typeof apps==='function'?apps():apps)),
        [SIDEBAR_TOOL_ENABLE_STORE]:structuredClone(typeof enableRecords==='function'?enableRecords():enableRecords),
        ...(cleanupRecords?{'opendesk.sidebar-tools.uninstall-cleanup.v1':structuredClone(typeof cleanupRecords==='function'?cleanupRecords():cleanupRecords)}:{}),
        ...(installEpoch===null?{}:{[TOOL_REVOCATION_EPOCHS_STORE]:typeof installEpoch==='object'?installEpoch:{[app.id]:installEpoch}}),
        ...(marketApp?{[MARKET_PROVENANCE_STORE]:{[app.id]:appDetailRequest}}:{})};
    },async set(values){await writePreference(values);},async remove(key){delete preferences[key];}},
    onChanged:{addListener:fn=>changes.add(fn),removeListener:fn=>changes.delete(fn)}
  }};
  const client={request(name,payload){
    if(name==='uninstallPageProgram')return uninstallPage(payload);
    if(onRequest&&name!=='listPagePrograms'){calls.push(name);return onRequest(name,payload);}
    assert.equal(name,'listPagePrograms');calls.push(name);return typeof pages==='function'?pages():pages;
  },
    subscribeConnection(fn){connections.add(fn);return()=>connections.delete(fn);}};
  const ui=createExtensionCenter({api,client,doc:f.doc,extensionList:f.adapter,isSidePanel:checkSidePanel,lockManager:locks,
    notify:(message,options)=>notices.push({message,options}),
    sidebarTools:customSidebarTools??{openTool(id){opened.push(id);return true;},openSettings:id=>settings.push(id),uninstallFromList:uninstallApp},
    taskWorkbench:{navigate(){return true;}}});
  t.after(()=>ui.dispose());
  return {...f,ui,opened,calls,notices,settings,preferences,emitStorage:event=>{for(const fn of changes)fn(event,'local');},
    connect:(connected=true)=>{for(const fn of connections)fn({connected});},
    row:key=>f.doc.querySelector(`[data-extension-key="${key}"][data-extension-action="main"]`)};
}

test('a native list App opens its use page after saving its route, and returning clears that route',async t=>{
  const gate=deferred(),preferences={[DETAIL_KEY]:'page:reader'};
  const f=fixture(t,{sidePanel:true,preferences,installEpoch:'approved-install',writePreference:async values=>{
    await gate.promise;Object.assign(preferences,structuredClone(values));
  }});
  await until(()=>f.row('app:quick-notes'));
  f.row('app:quick-notes').dispatch('click');
  await until(()=>f.state.view==='opening');
  assert.deepEqual(f.opened,[]);
  assert.equal(preferences[DETAIL_KEY],'page:reader');
  gate.resolve();
  await until(()=>f.opened.length===1);
  assert.deepEqual(preferences[DETAIL_KEY],{kind:'app-use',key:'app:quick-notes',installEpoch:'approved-install'});
  assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
  f.ui.exitAppUse(app.id);
  await until(()=>preferences[DETAIL_KEY]===null);
  assert.deepEqual(f.opened,[app.id]);
});

test('native startup uses the saved App route only for the same installed epoch',async t=>{
  for(const installEpoch of ['approved-install','replacement'])await t.test(installEpoch,async t=>{
    const saved={kind:'app-use',key:'app:quick-notes',installEpoch:'approved-install'};
    const preferences={[DETAIL_KEY]:saved},apps=deferred();
    const f=fixture(t,{sidePanel:true,preferences,apps:apps.promise,installEpoch,
      readDetail:()=>structuredClone(preferences[DETAIL_KEY])});
    const views=[],renderView=f.adapter.renderView;
    f.adapter.renderView=view=>{views.push({view,opened:f.opened.length});renderView(view);};
    f.ui.prepareDetailRestore();
    await f.ui.restoreLastDetail();
    assert.deepEqual(views,[{view:'restoring',opened:0}]);
    apps.resolve([app]);
    const matches=installEpoch===saved.installEpoch;
    await until(()=>matches?f.opened.length===1:preferences[DETAIL_KEY]===null);
    assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
    assert.deepEqual(f.opened,matches?[app.id]:[]);
    if(matches){
      assert.deepEqual(views,[{view:'restoring',opened:0},{view:'list',opened:1}]);
      assert.deepEqual(preferences[DETAIL_KEY],saved);
    }
  });
});

test('an installed detail chosen during native identity verification is remembered only on a verified panel',async t=>{
  for(const native of [true,false]){
    await t.test(native?'native Side Panel':'full tab',async t=>{
      let panel;
      const f=fixture(t,{checkSidePanel:()=>panel});
      await until(()=>f.row('page:reader'));
      f.row('page:reader').dispatch('click');
      assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
      assert.deepEqual(f.preferences,{},'pending identity does not authorize a write');
      panel=native;
      f.ui.onPanelContextResolved();
      await until(()=>f.state.view==='detail');
      assert.equal(f.state.detailModel.title,page.title);
      assert.deepEqual(f.preferences,native?{[DETAIL_KEY]:'page:reader'}:{});
      assert.deepEqual(f.opened,[]);
    });
  }
});

test('an installed detail becomes visible only after its native entry write settles',async t=>{
  const lock=testLocks(),hold=deferred(),commit=deferred(),preferences={};
  const block=lock.request(DETAIL_KEY,()=>hold.promise);
  const f=fixture(t,{sidePanel:true,locks:lock,preferences,async writePreference(values){
    await commit.promise;Object.assign(preferences,values);
  }});
  await until(()=>f.row('page:reader'));
  f.row('page:reader').dispatch('click');
  assert.equal(f.state.view,'opening');
  assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
  hold.resolve();await block;
  assert.equal(preferences[DETAIL_KEY],undefined);
  assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
  commit.resolve();await until(()=>f.state.view==='detail');
  assert.equal(preferences[DETAIL_KEY],'page:reader');
  assert.equal(f.state.detailModel.title,page.title);
});

test('an explicit verified App detail persists only its key; a new panel restores it, and Back forgets it',async t=>{
  const preferences={};
  await t.test('accept the verified installed App detail request',async t=>{
    const f=fixture(t,{preferences,sidePanel:true,marketApp:true});
    assert.equal(await f.ui.openInstalledAppDetail(appDetailRequest),true);
    await until(()=>f.state.view==='detail');
    assert.equal(f.doc.activeElement.id,'extension-center-back');
    assert.deepEqual(preferences,{[DETAIL_KEY]:'app:quick-notes'});
  });
  await t.test('reopen and go back',async t=>{
    const pages=deferred(),f=fixture(t,{preferences,sidePanel:true,pages:pages.promise});
    await f.ui.restoreLastDetail();
    await until(()=>f.state.view==='detail');
    assert.equal(f.state.detailModel.title,app.title);
    assert.equal(f.doc.activeElement.tagName,'BODY');
    assert.equal(f.state.detailModel.confirmation,null);
    assert.deepEqual(f.opened,[],'restoring details must not launch the sidebar app');
    f.doc.getElementById('extension-center-back').dispatch('click');
    await until(()=>preferences[DETAIL_KEY]===null);
    assert.equal(f.state.view,'list');
    assert.ok(f.doc.activeElement===f.row('app:quick-notes'),'Back restores focus to the App row');
    pages.resolve({installed:[page]});
  });
  await t.test('reopen after explicitly returning to the list',async t=>{
    const f=fixture(t,{preferences,sidePanel:true});
    await f.ui.restoreLastDetail();
    await until(()=>f.row('app:quick-notes'));
    assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
  });
});

test('native startup keeps the list hidden until it can restore the remembered Page home',async t=>{
  const pages=deferred(),f=fixture(t,{preferences:{[DETAIL_KEY]:'page:reader'},sidePanel:true,pages:pages.promise});
  const views=[],renderView=f.adapter.renderView;
  f.adapter.renderView=view=>{views.push(view);renderView(view);};
  f.ui.prepareDetailRestore();
  await f.ui.restoreLastDetail();
  await until(()=>f.row('app:quick-notes'));
  assert.equal(f.doc.getElementById('extension-center-list-view').hidden,true);
  assert.equal(f.doc.getElementById('extension-center-status').hidden,false);
  assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
  pages.resolve({installed:[page]});
  await until(()=>f.state.view==='detail');
  assert.deepEqual(views,['restoring','detail']);
  assert.equal(f.state.detailModel.title,page.title);
  assert.equal(f.doc.activeElement.tagName,'BODY');
  assert.equal(f.state.detailModel.confirmation,null);
  assert.deepEqual(f.opened,[]);
  assert.equal(f.calls.length,1);
});

test('a queued restore rechecks refreshed installation evidence before opening or forgetting',async t=>{
  for(const outcome of ['installed','removed','failed'])await t.test(outcome,async t=>{
    const locks=testLocks(),hold=deferred(),blocker=locks.request(DETAIL_KEY,()=>hold.promise);
    const preferences={[DETAIL_KEY]:'page:reader'};
    let pageRead=Promise.resolve({installed:[page]});
    const f=fixture(t,{sidePanel:true,locks,preferences,pages:()=>pageRead});
    await until(()=>f.row('page:reader'));await f.ui.restoreLastDetail();
    const late=deferred();pageRead=late.promise;const refresh=f.ui.refresh();
    hold.resolve();await blocker;await locks.request(DETAIL_KEY,()=>{});
    assert.equal(f.state.view??'list','list','pending evidence cannot open the cached row');
    assert.equal(preferences[DETAIL_KEY],'page:reader');
    if(outcome==='failed')late.reject(Error('Page unavailable'));
    else late.resolve({installed:outcome==='installed'?[page]:[]});
    await refresh;await locks.request(DETAIL_KEY,()=>{});
    if(outcome==='removed'){
      await until(()=>preferences[DETAIL_KEY]===null);
      assert.equal(f.state.view??'list','list');
      assert.equal(f.notices.filter(n=>n.message.includes('已无法恢复')).length,1);
    }else if(outcome==='installed')await until(()=>f.state.view==='detail');
    else{
      assert.equal(f.state.view??'list','list');assert.equal(preferences[DETAIL_KEY],'page:reader');
      pageRead=Promise.resolve({installed:[page]});await f.ui.refresh();
      await until(()=>f.state.view==='detail');
    }
  });
  await t.test('removed before acquiring the lock',async t=>{
    const locks=testLocks(),hold=deferred(),blocker=locks.request(DETAIL_KEY,()=>hold.promise);
    const preferences={[DETAIL_KEY]:'page:reader'};let installed=[page];
    const f=fixture(t,{sidePanel:true,locks,preferences,pages:async()=>({installed})});
    await until(()=>f.row('page:reader'));await f.ui.restoreLastDetail();
    installed=[];await f.ui.refresh();hold.resolve();await blocker;
    await until(()=>preferences[DETAIL_KEY]===null);
    assert.equal(f.state.view??'list','list');
    assert.equal(f.notices.filter(n=>n.message.includes('已无法恢复')).length,1);
  });
});

test('viewing a second installed detail replaces the first one without opening either extension',async t=>{
  const preferences={},otherPage={...page,programId:'other-reader',title:'另一项网页增强',manifestHash:'b'.repeat(64),
    authorization:{...page.authorization,installationId:'other-reader-install'}};
  const pages=Promise.resolve({installed:[page,otherPage]});
  await t.test('view the first Page, then return to the list and view the second Page',async t=>{
    const f=fixture(t,{preferences,pages,sidePanel:true});
    await until(()=>f.row('page:reader')&&f.row('page:other-reader'));
    f.row('page:reader').dispatch('click');
    await until(()=>preferences[DETAIL_KEY]==='page:reader');
    f.doc.getElementById('extension-center-back').dispatch('click');
    f.row('page:other-reader').dispatch('click');
    await until(()=>f.state.view==='detail');
    assert.equal(f.state.detailModel.title,otherPage.title);
    await until(()=>preferences[DETAIL_KEY]==='page:other-reader');
    assert.deepEqual(preferences,{[DETAIL_KEY]:'page:other-reader'});
    assert.deepEqual(f.opened,[]);
  });
  await t.test('reopen on the second Page detail home',async t=>{
    const f=fixture(t,{preferences,pages,sidePanel:true});
    await f.ui.restoreLastDetail();
    await until(()=>f.state.view==='detail');
    assert.equal(f.state.detailModel.title,otherPage.title);
    assert.equal(f.state.detailModel.confirmation,null);
    assert.deepEqual(f.opened,[]);
  });
});

test('a failed Page read preserves the preference until an authoritative absence clears it and notifies once',async t=>{
  const pages=deferred(),preferences={[DETAIL_KEY]:'page:removed'};
  let pageRead=pages.promise;
  const f=fixture(t,{preferences,sidePanel:true,pages:()=>pageRead});
  f.ui.prepareDetailRestore();
  await f.ui.restoreLastDetail();
  await until(()=>f.row('app:quick-notes'));
  assert.equal(preferences[DETAIL_KEY],'page:removed');
  assert.deepEqual(f.notices,[]);
  pages.reject(Error('Page authority unavailable'));
  await until(()=>f.state.statusModel.text.includes('Page authority unavailable'));
  assert.equal(f.doc.getElementById('extension-center-list-view').hidden,false);
  assert.equal(preferences[DETAIL_KEY],'page:removed');
  assert.deepEqual(f.notices,[]);
  pageRead=Promise.resolve({installed:[page]});
  await f.ui.refresh();
  await until(()=>f.notices.length===1);
  assert.equal(preferences[DETAIL_KEY],null);
  assert.equal(f.state.view??'list','list');
  assert.match(f.notices[0].message,/已无法恢复/);
  assert.equal(f.notices[0].options.type,'info');
  await f.ui.refresh();await f.ui.restoreLastDetail();
  assert.equal(f.notices.length,1);
});

test('malformed preference is forgotten; reopening with no preference is silent',async t=>{
  const preferences={[DETAIL_KEY]:'not-a-detail-id'};
  await t.test('with a malformed ID',async t=>{
    const f=fixture(t,{preferences,sidePanel:true});
    await f.ui.restoreLastDetail();
    await until(()=>f.notices.length===1);
    assert.equal(preferences[DETAIL_KEY],null);
    assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
  });
  await t.test('with no ID',async t=>{
    const f=fixture(t,{preferences,sidePanel:true});
    await f.ui.restoreLastDetail();
    assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
    assert.deepEqual(f.notices,[]);
  });
});

test('self storage notifications before invalidation completes preserve the single unavailable notice',async t=>{
  for(const saved of ['page:removed','not-a-detail-id'])await t.test(saved,async t=>{
    const preferences={[DETAIL_KEY]:saved};let f;
    f=fixture(t,{sidePanel:true,preferences,writePreference:async values=>{
      const changes=Object.fromEntries(Object.entries(values).map(([key,newValue])=>
        [key,{oldValue:preferences[key],newValue}]));
      Object.assign(preferences,values);f.emitStorage(changes);
    }});
    await f.ui.restoreLastDetail();
    await until(()=>f.notices.some(row=>row.message.includes('已无法恢复')));
    assert.equal(preferences[DETAIL_KEY],null);assert.equal(f.state.view??'list','list');
    await f.ui.refresh();await f.ui.restoreLastDetail();
    assert.equal(f.notices.filter(row=>row.message.includes('已无法恢复')).length,1);
  });
});

test('a stale invalid-ID read cannot erase a later saved detail',async t=>{
  const preferences={[DETAIL_KEY]:'app:removed'},saved=deferred();
  let reads=0;
  const f=fixture(t,{preferences,sidePanel:true,readDetail:()=>++reads===1?saved.promise:preferences[DETAIL_KEY]});
  const pending=f.ui.restoreLastDetail();
  await until(()=>f.row('app:quick-notes'));
  preferences[DETAIL_KEY]='page:reader';
  saved.resolve('app:removed');await pending;
  await until(()=>reads===2);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(preferences[DETAIL_KEY],'page:reader');
  assert.deepEqual(f.notices,[]);
});

test('opening App settings explicitly exits and forgets its detail',async t=>{
  const f=fixture(t,{preferences:{[DETAIL_KEY]:'app:quick-notes'},sidePanel:true});
  await f.ui.restoreLastDetail();
  await until(()=>f.state.view==='detail');
  f.doc.querySelector('[data-ec-detail-action="settings"]').dispatch('click');
  await until(()=>f.preferences[DETAIL_KEY]===null);
  assert.equal(f.state.view,'list');
  assert.deepEqual(f.settings,[app.id]);
});

test('confirmed uninstalls forget only the corresponding saved detail',async t=>{
  for(const kind of ['app','page']){
    const target=kind==='app'?'app:quick-notes':'page:reader';
    for(const saved of ['app:quick-notes','page:reader'])await t.test(kind+' with '+saved,async t=>{
      let apps=[app],pages=[page],attempts=0;
      const preferenceKey=detailMemoryPreferenceKey(target),otherKey=detailMemoryPreferenceKey(
        target.startsWith('app:')?'page:quick-notes':'app:reader');
      const f=fixture(t,{sidePanel:true,preferences:{[DETAIL_KEY]:saved,[preferenceKey]:false,[otherKey]:false},apps:()=>apps,pages:async()=>({installed:pages}),
        uninstallApp:async()=>{attempts++;apps=[];return true;},
        uninstallPage:async identity=>{attempts++;pages=[];return {...identity,uninstalled:true,nativeState:'unregistered'};}});
      await until(()=>f.row('app:quick-notes')&&f.row('page:reader'));
      f.state.rowsModel.onMore(target,f.row(target));
      f.state.rowMenuModel.items.find(item=>item.id==='uninstall').onClick({isTrusted:true});
      f.doc.querySelector('.od-uninstall-confirm').dispatch('click');
      await until(()=>attempts===1&&!f.state.rowsModel.pendingKey);
      if(saved===target)await until(()=>f.preferences[DETAIL_KEY]===null);
      else assert.equal(f.preferences[DETAIL_KEY],saved);
      await until(()=>!(preferenceKey in f.preferences));
      assert.equal(f.preferences[otherKey],false,'another type with the same ID retains its preference');
      assert.equal(f.row(target),null);
    });
  }
});

test('confirmed App uninstall cleans its preference despite an unrelated Page read failure',async t=>{
  let apps=[app],pageFails=false,attempts=0;
  const key='app:'+app.id,preference=detailMemoryPreferenceKey(key);
  const preferences={[DETAIL_KEY]:key,[preference]:false};
  const f=fixture(t,{sidePanel:true,preferences,apps:()=>apps,
    pages:async()=>{if(pageFails)throw Error('Page unavailable');return {installed:[page]};},
    uninstallApp:async()=>{attempts++;apps=[];pageFails=true;return true;}});
  await until(()=>f.row(key)&&f.row('page:reader'));
  f.state.rowsModel.onMore(key,f.row(key));
  f.state.rowMenuModel.items.find(item=>item.id==='uninstall').onClick({isTrusted:true});
  f.doc.querySelector('.od-uninstall-confirm').dispatch('click');
  await until(()=>attempts===1&&!f.state.rowsModel.pendingKey&&!(preference in preferences));
  assert.equal(preferences[DETAIL_KEY],null);assert.equal(f.row(key),null);
});

test('the full tab and other sidebar tabs do not read or apply the detail preference',async t=>{
  for(const options of [{sidePanel:false},{sidePanel:true,tab:'workflow'}]){
    await t.test(JSON.stringify(options),async t=>{
      let reads=0;
      const f=fixture(t,{...options,readDetail:()=>{reads++;return 'app:quick-notes';}});
      await f.ui.restoreLastDetail();
      await until(()=>f.row('app:quick-notes'));
      assert.equal(reads,0);
      assert.equal(f.doc.getElementById('extension-center-detail').hidden,true);
      if(!options.sidePanel){
        await until(()=>f.row('page:reader'));
        f.row('page:reader').dispatch('click');
        assert.equal(f.state.detailModel.title,page.title);
        await new Promise(resolve=>setImmediate(resolve));
        assert.deepEqual(f.preferences,{});
      }
    });
  }
});

test('an explicit verified App detail request wins over a pending preference read',async t=>{
  const saved=deferred(),preferences={[DETAIL_KEY]:'page:reader'};
  const f=fixture(t,{preferences,sidePanel:true,marketApp:true,readDetail:()=>saved.promise});
  const restore=f.ui.restoreLastDetail();
  await until(()=>f.row('app:quick-notes')&&f.row('page:reader'));
  assert.equal(await f.ui.openInstalledAppDetail(appDetailRequest),true);
  saved.resolve('page:reader');await restore;
  assert.equal(f.state.detailModel.title,app.title);
  assert.equal(preferences[DETAIL_KEY],'app:quick-notes');
});

test('selecting an installed Page wins over a pending preference read',async t=>{
  const saved=deferred(),preferences={[DETAIL_KEY]:'app:quick-notes'};
  const f=fixture(t,{preferences,sidePanel:true,readDetail:()=>saved.promise});
  const restore=f.ui.restoreLastDetail();
  await until(()=>f.row('page:reader'));
  f.row('page:reader').dispatch('click');
  saved.resolve('app:quick-notes');await restore;
  await until(()=>preferences[DETAIL_KEY]==='page:reader');
  assert.equal(f.state.detailModel.title,page.title);
  assert.deepEqual(f.opened,[]);
});

test('the detail switch opts out in place; reopening stays on the list and enabling waits for the next entry',async t=>{
  const preferences={};
  await t.test('default-on control and opt-out',async t=>{
    const f=fixture(t,{preferences,sidePanel:true});
    await until(()=>f.row('page:reader'));
    f.row('page:reader').dispatch('click');
    await until(()=>f.state.detailModel.detailMemory.known&&preferences[DETAIL_KEY]==='page:reader');
    const control=f.doc.querySelector('[data-ec-detail-action="detail-memory"]');
    assert.equal(control.querySelector('input').checked,true);
    assert.equal(control.querySelector('input').getAttribute('aria-labelledby'),'extension-detail-memory-label');
    toggleMemory(f);
    await until(()=>preferences[detailMemoryPreferenceKey('page:reader')]===false);
    assert.equal(preferences[DETAIL_KEY],null);
    assert.equal(f.state.view,'detail');
    assert.equal(f.state.detailModel.title,page.title);
    assert.deepEqual(f.opened,[]);
    assert.equal(f.doc.querySelector('[data-ec-detail-action="detail-memory"] input').checked,false);
  });
  await t.test('reopen, visit opted-out detail, enable, then enter again',async t=>{
    const f=fixture(t,{preferences,sidePanel:true});
    await f.ui.restoreLastDetail();await until(()=>f.row('page:reader'));
    assert.equal(f.state.view??'list','list');
    f.row('page:reader').dispatch('click');
    await until(()=>f.state.detailModel.detailMemory.known);
    assert.equal(preferences[DETAIL_KEY],null);
    toggleMemory(f);
    await until(()=>preferences[detailMemoryPreferenceKey('page:reader')]===true);
    assert.equal(preferences[DETAIL_KEY],null);
    f.doc.getElementById('extension-center-back').dispatch('click');
    f.row('page:reader').dispatch('click');
    await until(()=>preferences[DETAIL_KEY]==='page:reader');
  });
});

test('App detail exposes the same local preference without making its settings page restorable',async t=>{
  const f=fixture(t,{sidePanel:true,marketApp:true});
  await f.ui.openInstalledAppDetail(appDetailRequest);
  await until(()=>f.state.detailModel.detailMemory.known);
  const control=f.doc.querySelector('[data-ec-detail-action="detail-memory"]');
  assert.ok(control,'App details with a Settings action must still expose the preference');
  toggleMemory(f);
  await until(()=>f.preferences[detailMemoryPreferenceKey('app:quick-notes')]===false);
  assert.equal(f.preferences[DETAIL_KEY],null);
  f.doc.querySelector('[data-ec-detail-action="settings"]').dispatch('click');
  assert.deepEqual(f.settings,[app.id]);assert.equal(f.state.view,'list');
});

test('AI Scroll Navigation exposes memory in its existing settings and restores only the home view',async t=>{
  const scroll={...page,programId:'opendesk.ai-scroll-navigation',title:'AI 对话滚动导航'};
  const preferences={},pages=Promise.resolve({installed:[scroll]});
  await t.test('change the preference from existing settings',async t=>{
    const f=fixture(t,{sidePanel:true,preferences,pages});
    await until(()=>f.row('page:'+scroll.programId));f.row('page:'+scroll.programId).dispatch('click');
    await until(()=>f.state.detailModel.detailMemory.known&&!f.doc.getElementById('scroll-settings')?.disabled);
    assert.equal(f.doc.querySelector('[data-ec-detail-action="detail-memory"]'),null);
    f.doc.getElementById('scroll-settings').dispatch('click');
    assert.ok(f.doc.querySelector('[data-ec-detail-action="detail-memory"]'));
    toggleMemory(f);await until(()=>f.state.detailModel.detailMemory.enabled===false&&!f.state.detailModel.detailMemory.saving);
    toggleMemory(f);await until(()=>f.state.detailModel.detailMemory.enabled===true&&!f.state.detailModel.detailMemory.saving);
    f.doc.getElementById('extension-center-back').dispatch('click');
    f.doc.getElementById('extension-center-back').dispatch('click');
    assert.equal(f.state.view,'list');
    f.row('page:'+scroll.programId).dispatch('click');
    await until(()=>preferences[DETAIL_KEY]==='page:'+scroll.programId);
    f.doc.getElementById('scroll-settings').dispatch('click');
  });
  await t.test('new document starts at the detail home',async t=>{
    const f=fixture(t,{sidePanel:true,preferences,pages});
    await f.ui.restoreLastDetail();await until(()=>f.state.view==='detail');
    assert.equal(f.state.detailModel.title,scroll.title);
    assert.equal(f.doc.querySelector('[data-ec-detail-action="detail-memory"]'),null);
    assert.ok(f.doc.getElementById('scroll-settings'));
    assert.deepEqual(f.opened,[]);
  });
});

test('the switch keeps its input keyboard path and rejects untrusted pointer changes',async t=>{
  const f=fixture(t,{sidePanel:true});
  await until(()=>f.row('page:reader'));f.row('page:reader').dispatch('click');
  await until(()=>f.state.detailModel.detailMemory.known&&f.preferences[DETAIL_KEY]==='page:reader');
  toggleMemory(f,{trusted:false});await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.preferences[detailMemoryPreferenceKey('page:reader')],undefined);
  toggleMemory(f,{keyboard:true});
  await until(()=>f.preferences[detailMemoryPreferenceKey('page:reader')]===false);
  assert.equal(f.preferences[DETAIL_KEY],null);assert.equal(f.state.view,'detail');
});

test('a failed preference read is unknown; recheck reads without replaying the earlier navigation',async t=>{
  let failed=true;
  const preferences={},f=fixture(t,{preferences,sidePanel:true,readPreference:async key=>{
    if(failed)throw Error('unavailable');return preferences[key];
  }});
  await until(()=>f.row('page:reader'));f.row('page:reader').dispatch('click');
  await until(()=>f.state.detailModel.detailMemory.error);
  assert.equal(f.state.detailModel.detailMemory.known,false);
  assert.equal(f.doc.querySelector('[data-ec-detail-action="detail-memory"] input').disabled,true);
  assert.equal(preferences[DETAIL_KEY],undefined,'failed reads do not imply default-on');
  assert.ok(f.doc.querySelector('[role="alert"]'));
  failed=false;
  f.doc.querySelector('section[aria-labelledby="extension-detail-memory-label"] button').dispatch('click');
  await until(()=>f.state.detailModel.detailMemory.known);
  assert.equal(preferences[DETAIL_KEY],undefined);
});

test('a preference save failure keeps the old control value, reports unknown, and leaves navigation usable',async t=>{
  let fail=false;
  const preferences={},f=fixture(t,{preferences,sidePanel:true,writePreference:async values=>{
    if(fail)throw Error('write unavailable');Object.assign(preferences,values);
  }});
  await until(()=>f.row('page:reader'));f.row('page:reader').dispatch('click');
  await until(()=>f.state.detailModel.detailMemory.known&&preferences[DETAIL_KEY]==='page:reader');
  fail=true;
  toggleMemory(f);
  await until(()=>f.state.detailModel.detailMemory.error);
  assert.equal(f.state.detailModel.detailMemory.enabled,true);
  assert.equal(f.state.detailModel.detailMemory.known,false);
  assert.equal(f.notices.some(row=>row.message.includes('已关闭')),false);
  assert.equal(f.state.view,'detail');
  fail=false;f.doc.getElementById('extension-center-back').dispatch('click');
  await until(()=>preferences[DETAIL_KEY]===null);assert.equal(f.state.view,'list');
});

test('an old preference read cannot overwrite a change from another sidebar document',async t=>{
  const read=deferred(),preferences={},key=detailMemoryPreferenceKey('page:reader');let reads=0;
  const f=fixture(t,{preferences,sidePanel:true,readPreference:async k=>{
    if(k===key&&++reads===1)return read.promise;
    return preferences[k];
  }});
  await until(()=>f.row('page:reader'));f.row('page:reader').dispatch('click');
  await until(()=>reads===2);
  preferences[key]=false;f.emitStorage({[key]:{newValue:false}});
  await until(()=>f.state.detailModel.detailMemory.known&&f.state.detailModel.detailMemory.enabled===false);
  read.resolve(true);await new Promise(resolve=>setImmediate(resolve));
  assert.equal(f.state.detailModel.detailMemory.enabled,false);
});

test('a preference notification during save triggers read-only reconciliation before displaying a stale result',async t=>{
  const locks=testLocks(),delivered=deferred(),release=deferred(),key=detailMemoryPreferenceKey('page:reader');
  let hold=false;
  const wrapped={request(name,work){
    return locks.request(name,work).then(async result=>{
      if(hold){hold=false;delivered.resolve();await release.promise;}
      return result;
    });
  }};
  const f=fixture(t,{sidePanel:true,locks:wrapped});
  await until(()=>f.row('page:reader'));f.row('page:reader').dispatch('click');
  await until(()=>f.state.detailModel.detailMemory.known&&f.preferences[DETAIL_KEY]==='page:reader');
  hold=true;toggleMemory(f);await delivered.promise;
  f.preferences[key]=true;f.emitStorage({[key]:{oldValue:false,newValue:true}});
  release.resolve();
  await until(()=>!f.state.detailModel.detailMemory.loading&&!f.state.detailModel.detailMemory.saving);
  assert.equal(f.state.detailModel.detailMemory.enabled,true);
  assert.equal(f.state.detailModel.detailMemory.known,true);
  assert.equal(f.notices.some(row=>row.message.includes('已关闭')),false);
});

test('installed apps render and open without waiting for Page authority',async t=>{
  const pages=deferred(),f=fixture(t,{pages:pages.promise});
  await until(()=>f.row('app:quick-notes'));
  assert.equal(f.state.feedbackModel.showEmpty,false);
  assert.equal(f.row('page:reader'),null,'pending Page state is not guessed');
  f.row('app:quick-notes').dispatch('click');
  assert.deepEqual(f.opened,['quick-notes']);
  pages.resolve({installed:[page]});
  await until(()=>f.row('page:reader'));
  assert.ok(f.row('app:quick-notes'));
});

test('installed Pages render without waiting for app storage and retain source failures',async t=>{
  const apps=deferred(),f=fixture(t,{apps:apps.promise});
  await until(()=>f.row('page:reader'));
  assert.equal(f.state.feedbackModel.showEmpty,false);
  assert.equal(f.row('app:quick-notes'),null);
  apps.reject(Error('app storage unavailable'));
  await until(()=>f.state.statusModel.text.includes('app storage unavailable'));
  assert.ok(f.row('page:reader'));
  assert.match(f.state.statusModel.text,/app storage unavailable/);
});

test('initial Host connection reuses the pending Page read; reconnect refreshes current facts',async t=>{
  const pages=deferred(),f=fixture(t,{pages:pages.promise});
  f.connect();
  assert.equal(f.calls.length,1,'initial request already waits for this Host connection');
  pages.resolve({installed:[page]});
  await until(()=>f.row('page:reader')&&f.row('app:quick-notes'));
  f.connect();
  assert.equal(f.calls.length,2,'a later connection must revalidate installation state');
});

test('a real reconnect refreshes Page facts while the independent app source is still pending',async t=>{
  const apps=deferred(),reads=[Promise.resolve({installed:[page]}),Promise.resolve({installed:[]})];
  const f=fixture(t,{apps:apps.promise,pages:()=>reads.shift()});
  f.connect();
  await until(()=>f.row('page:reader'));
  f.connect(false);f.connect();
  assert.equal(f.calls.length,2);
  await until(()=>!f.row('page:reader'));
  apps.resolve([app]);
  await until(()=>f.row('app:quick-notes'));
});

test('the first successful connection retries a failed Page read even while apps are pending',async t=>{
  const apps=deferred(),reads=[Promise.reject(Error('Host registration failed')),Promise.resolve({installed:[page]})];
  const f=fixture(t,{apps:apps.promise,pages:()=>reads.shift()});
  // The rejected transport settles before the next event-loop turn; catalog
  // fetch diagnostics may independently own the visible status in this fixture.
  await new Promise(resolve=>setImmediate(resolve));
  f.connect();
  assert.equal(f.calls.length,2);
  await until(()=>f.row('page:reader'));
  apps.resolve([app]);
  await until(()=>f.row('app:quick-notes'));
});

test('progressive rendering does not turn a pending or failed full readback into success',async t=>{
  const pages=deferred(),f=fixture(t,{pages:pages.promise});
  let complete=false;
  const readback=f.ui.refresh().then(result=>{complete=true;return result;});
  await until(()=>f.row('app:quick-notes'));
  assert.equal(complete,false,'an early app row is not a completed Page readback');
  pages.reject(Error('Page authority unavailable'));
  assert.equal(await readback,false);
  assert.ok(f.row('app:quick-notes'));
  assert.equal(f.row('page:reader'),null);
  assert.match(f.state.statusModel.text,/Page authority unavailable/);
});

test('inventory read failures leave validated rows visible and offer retry in the React list',async t=>{
  for(const [source,failedKey,validatedKey] of [
    ['apps','app:quick-notes','page:reader'],['pages','page:reader','app:quick-notes']
  ])await t.test(source,async t=>{
    let fail=false;
    const f=fixture(t,{apps:async()=>{
      if(fail&&source==='apps')throw Error('fixture inventory unavailable');
      return [app];
    },pages:async()=>{
      if(fail&&source==='pages')throw Object.assign(Error('The existing installation database is unavailable'),{code:'E_STORAGE_MISSING'});
      return {installed:[page]};
    }});
    await until(()=>f.row(failedKey)&&f.row(validatedKey));
    fail=true;
    const calls=f.calls.length;
    assert.equal(await f.ui.refresh(),false);
    assert.equal(f.calls.length,calls+1,'a true read error does not trigger the development retry loop');
    assert.equal(f.row(failedKey),null,'stale rows from the failed source are unverified');
    assert.ok(f.row(validatedKey)?.getClientRects().length);
    const status=f.doc.getElementById('extension-center-status');
    assert.equal(status.getAttribute('role'),'status');
    assert.equal(status.dataset.state,'error');
    assert.match(status.textContent,source==='pages'?/无法找到原安装数据库.*重试读取/:/fixture inventory unavailable/);
    const retry=f.doc.querySelector('.ec-read-retry');
    assert.ok(retry?.getClientRects().length,'inventory failures offer a visible retry');
    assert.equal(retry.textContent,'重试读取');
    retry.dispatch('click',{isTrusted:false});
    assert.equal(f.calls.length,calls+1);

    fail=false;
    retry.dispatch('click');
    assert.equal(status.dataset.state,'loading');
    assert.ok(f.row(validatedKey)?.getClientRects().length);
    await until(()=>f.row(failedKey)&&status.dataset.state!=='loading');
    assert.equal(f.calls.length,calls+2);
    assert.equal(f.doc.querySelector('.ec-read-retry'),null);
    assert.ok(f.row(validatedKey)?.getClientRects().length);
    assert.doesNotMatch(status.textContent,/无法找到原安装数据库|fixture inventory unavailable|正在刷新扩展/);
  });
});

const developmentHold=()=>Object.assign(new Error('developer worker diagnostic'),{code:'E_DEV_RELOADING'});

test('an update hold rechecks only the Page inventory and restores it from fresh readback',async t=>{
  let held=false,appReads=0;
  const f=fixture(t,{apps:async()=>{appReads++;return [app];},pages:async()=>{
    if(held)throw developmentHold();
    return {installed:[page]};
  }});
  await until(()=>f.row('page:reader')&&f.row('app:quick-notes'));
  held=true;
  const readback=f.ui.refresh();
  await until(()=>f.state.statusModel?.state==='loading');
  assert.match(f.state.statusModel.text,/正在重试读取网页增强/);
  assert.ok(f.row('app:quick-notes'));
  assert.equal(f.row('page:reader'),null,'blocked inventory is not authoritative');
  assert.equal(f.state.feedbackModel.showEmpty,false);
  assert.equal(f.doc.querySelector('.ec-read-retry'),null);
  held=false;
  assert.equal(await readback,true);
  assert.equal(appReads,2);
  assert.deepEqual(f.calls,['listPagePrograms','listPagePrograms','listPagePrograms']);
  assert.ok(f.row('page:reader'));
  assert.doesNotMatch(f.state.statusModel.text,/开发更新|developer worker diagnostic/);
});

test('a prolonged update offers a trusted read-only retry after the automatic attempts stop',async t=>{
  let held=true;
  const f=fixture(t,{pages:async()=>{
    if(held)throw developmentHold();
    return {installed:[page]};
  }});
  const initialCalls=f.calls.length;
  assert.equal(await f.ui.refresh({pageReadback:true}),false);
  assert.equal(f.calls.length-initialCalls,5,'automatic retries are bounded');
  assert.equal(f.state.statusModel.state,'info');
  assert.match(f.state.statusModel.text,/开发更新结束后，请重试/);
  assert.doesNotMatch(f.state.statusModel.text,/读取失败|developer worker diagnostic/);
  const retry=f.doc.querySelector('.ec-read-retry');
  assert.equal(retry.textContent,'重试读取');
  retry.dispatch('click',{isTrusted:false});
  assert.equal(f.calls.length-initialCalls,5);
  held=false;
  retry.dispatch('click');
  await until(()=>f.row('page:reader'));
  assert.equal(f.calls.length-initialCalls,6);
  assert.equal(f.doc.querySelector('.ec-read-retry'),null);
});

test('empty state waits for both sources, and disposal ignores late Page results',async t=>{
  const pages=deferred(),f=fixture(t,{apps:Promise.resolve([]),pages:pages.promise});
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.equal(f.state.feedbackModel.showEmpty,false);
  f.ui.dispose();pages.resolve({installed:[page]});
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.equal(f.row('page:reader'),null);
});

test('late success or failure from a superseded refresh cannot replace current installed facts',async t=>{
  const oldApps=deferred(),oldPages=deferred();
  const appReads=[oldApps.promise,Promise.resolve([])],pageReads=[oldPages.promise,Promise.resolve({installed:[]})];
  const f=fixture(t,{apps:()=>appReads.shift(),pages:()=>pageReads.shift()});
  assert.equal(await f.ui.refresh(),true);
  assert.equal(f.state.feedbackModel.showEmpty,true);
  oldApps.reject(Error('stale failure'));oldPages.resolve({installed:[page]});
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.equal(f.row('page:reader'),null);
  assert.equal(f.row('app:quick-notes'),null);
  assert.doesNotMatch(f.state.statusModel.text,/stale failure/);
});

test('clicking or restoring an app waits for sidebarTools.ready instead of falsely deferring open',async t=>{
  for(const sidePanel of [true,false]){
    const hostReady=deferred(),opened=[];
    let hostSettled=false;
    const f=fixture(t,{sidePanel,installEpoch:'ep-1',sidebarTools:{
      ready:hostReady.promise,
      openTool(id){if(!hostSettled)return undefined;opened.push(id);return 'inst-1';},
      openSettings(){return true;}
    }});
    await until(()=>f.row('app:quick-notes'));
    f.row('app:quick-notes').dispatch('click');
    await new Promise(resolve=>setTimeout(resolve,15));
    assert.deepEqual(opened,[]);
    assert.equal(f.notices.filter(n=>n.options?.type==='error').length,0);
    hostSettled=true;hostReady.resolve();
    await until(()=>opened.length===1);
    assert.deepEqual(opened,['app:quick-notes'.slice(4)]);
    assert.equal(f.notices.filter(n=>n.options?.type==='error').length,0);
  }
  const restoreReady=deferred(),openedRestore=[];
  let settled=false;
  const fRestore=fixture(t,{sidePanel:true,installEpoch:'ep-1',
    preferences:{[DETAIL_KEY]:{kind:'app-use',key:'app:quick-notes',installEpoch:'ep-1'}},
    sidebarTools:{
      ready:restoreReady.promise,
      openTool(id){if(!settled)return undefined;openedRestore.push(id);return 'inst-2';},
      openSettings(){return true;}
    }});
  fRestore.ui.restoreLastDetail();
  await until(()=>fRestore.row('app:quick-notes'));
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.deepEqual(openedRestore,[]);
  assert.equal(fRestore.notices.filter(n=>n.options?.type==='error').length,0);
  settled=true;restoreReady.resolve();
  await until(()=>openedRestore.length===1);
  assert.deepEqual(openedRestore,['quick-notes']);
  assert.equal(fRestore.notices.filter(n=>n.options?.type==='error').length,0);
});

test('ExtensionCenter waits for sidebarTools.ready/officialReady for lifecycle, import and review entries',async t=>{
  const hostReady=deferred(),officialReady=deferred();
  let readySettled=false,officialSettled=false;
  const calls=[];
  const makeTools=()=>({
    ready:hostReady.promise,
    officialReady:officialReady.promise,
    canPresentMarketReview:()=>readySettled,
    openTool:()=>true,
    openSettings:()=>true,
    toggleEnabled(id,event,options){
      if(!readySettled)return false;
      calls.push(['toggleEnabled',id,options?.expectedEnabled]);
      return Promise.resolve(true);
    },
    async uninstallFromList(id){
      if(!readySettled)return false;
      calls.push(['uninstallFromList',id]);
      return true;
    },
    async retryUninstallCleanup(id){
      if(!readySettled)return {state:'blocked',toolId:id};
      calls.push(['retryUninstallCleanup',id]);
      return {state:'cleaned',toolId:id};
    },
    openImport(){if(!readySettled)return false;calls.push(['openImport']);return true;},
    openImportFiles(files){if(!readySettled)return false;calls.push(['openImportFiles',files.map(f=>f.name)]);return true;},
    openOfficialReview(id){if(!readySettled||!officialSettled)return false;calls.push(['openOfficialReview',id]);return true;}
  });

  // 1) Row menu toggleEnabled waits for sidebarTools.ready, then confirms after readback.
  const enableMap={[app.id]:true};
  const fToggle=fixture(t,{
    enableRecords:()=>enableMap,
    apps:()=>[app],
    sidebarTools:{
      ...makeTools(),
      toggleEnabled(id,event,options){
        if(!readySettled)return false;
        calls.push(['toggleEnabled',id,options?.expectedEnabled]);
        enableMap[id]=false;
        return Promise.resolve(true);
      }
    }
  });
  await until(()=>fToggle.doc.querySelector('[data-extension-key="app:quick-notes"][data-extension-action="more"]'));
  fToggle.doc.querySelector('[data-extension-key="app:quick-notes"][data-extension-action="more"]').dispatch('click');
  const menuButtons=[...fToggle.doc.querySelectorAll('#extension-center-row-menu button')];
  const disableBtn=menuButtons.find(b=>/停用/.test(b.textContent));
  assert.ok(disableBtn);
  disableBtn.dispatch('click',{isTrusted:true});
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.deepEqual(calls,[]);
  readySettled=true;hostReady.resolve();
  await until(()=>calls.some(c=>c[0]==='toggleEnabled'));
  assert.deepEqual(calls,[['toggleEnabled','quick-notes',true]]);
  await until(()=>fToggle.state.rowsModel.togglingKeys.length===0&&
    fToggle.state.rowsModel.rows.find(r=>r.key==='app:quick-notes')?.enabled===false);
  assert.equal(fToggle.notices.filter(n=>n.options?.type==='error').length,0);

  // 2) Import menu & dropped files wait for sidebarTools.ready without failing early.
  calls.length=0;readySettled=false;
  const hostReady2=deferred(),officialReady2=deferred();
  const fImport=fixture(t,{sidebarTools:{
    ...makeTools(),
    ready:hostReady2.promise,officialReady:officialReady2.promise
  }});
  await until(()=>fImport.row('app:quick-notes'));
  fImport.state.toolbarModel.onImport();
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.deepEqual(calls,[]);
  readySettled=true;hostReady2.resolve();
  await until(()=>calls.some(c=>c[0]==='openImport'));
  assert.deepEqual(calls,[['openImport']]);

  calls.length=0;readySettled=false;
  const hostReady3=deferred();
  const fDrop=fixture(t,{sidebarTools:{
    ...makeTools(),
    ready:hostReady3.promise,officialReady:Promise.resolve()
  }});
  await until(()=>fDrop.row('app:quick-notes'));
  const filePromise=fDrop.state.toolbarModel.onImportFiles([{
    name:'demo.opendesk-tool.json',size:16,text:async()=>'{"format":"test"}'
  }]);
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.deepEqual(calls,[]);
  readySettled=true;hostReady3.resolve();
  await filePromise;
  assert.deepEqual(calls,[['openImportFiles',['demo.opendesk-tool.json']]]);

  // 3) Pending ready action is cancelled if the user navigates to another tab before readiness.
  calls.length=0;readySettled=false;
  const hostReady4=deferred();
  const fTabAway=fixture(t,{sidebarTools:{
    ...makeTools(),
    ready:hostReady4.promise,officialReady:Promise.resolve()
  }});
  await until(()=>fTabAway.row('app:quick-notes'));
  fTabAway.state.toolbarModel.onImport();
  fTabAway.doc.documentElement.dataset.opendeskTab='tasks';
  readySettled=true;hostReady4.resolve();
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.deepEqual(calls,[]);

  // 4) uninstallFromList and retryUninstallCleanup wait for sidebarTools.ready.
  calls.length=0;readySettled=false;
  const hostReady5=deferred();
  const installedList=[app];
  const fUninstall=fixture(t,{
    apps:()=>installedList,
    sidebarTools:{
      ...makeTools(),
      ready:hostReady5.promise,
      async uninstallFromList(id){
        if(!readySettled)return false;
        calls.push(['uninstallFromList',id]);
        installedList.length=0;
        return true;
      }
    }
  });
  await until(()=>fUninstall.doc.querySelector('[data-extension-key="app:quick-notes"][data-extension-action="more"]'));
  fUninstall.doc.querySelector('[data-extension-key="app:quick-notes"][data-extension-action="more"]').dispatch('click');
  const uninstallBtn=[...fUninstall.doc.querySelectorAll('#extension-center-row-menu button')].find(b=>/卸载/.test(b.textContent));
  uninstallBtn.dispatch('click',{isTrusted:true});
  await until(()=>fUninstall.state.uninstallModel);
  fUninstall.state.uninstallModel.onConfirm({isTrusted:true});
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.deepEqual(calls,[]);
  readySettled=true;hostReady5.resolve();
  await until(()=>calls.some(c=>c[0]==='uninstallFromList'));
  assert.deepEqual(calls,[['uninstallFromList','quick-notes']]);

  calls.length=0;readySettled=false;
  const hostReady6=deferred();
  let cleanupPending=true;
  const fCleanup=fixture(t,{
    apps:[],
    cleanupRecords:()=>cleanupPending?{'orphan-app':{version:'1.0.0',createdAt:1}}:{},
    sidebarTools:{
      ...makeTools(),
      ready:hostReady6.promise,
      async retryUninstallCleanup(id){
        if(!readySettled)return {state:'blocked',toolId:id};
        calls.push(['retryUninstallCleanup',id]);
        cleanupPending=false;
        return {state:'cleaned',toolId:id};
      }
    }
  });
  fCleanup.state.toolbarModel.onScope('available');
  await until(()=>fCleanup.state.recoveryModel?.ids?.includes('orphan-app'));
  fCleanup.state.recoveryModel.onRetry('orphan-app',{isTrusted:true});
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.deepEqual(calls,[]);
  readySettled=true;hostReady6.resolve();
  await until(()=>calls.some(c=>c[0]==='retryUninstallCleanup'));
  assert.deepEqual(calls,[['retryUninstallCleanup','orphan-app']]);
  await until(()=>!fCleanup.state.recoveryModel?.ids?.length);

  // 5) openOfficialReview waits for BOTH sidebarTools.ready and sidebarTools.officialReady.
  calls.length=0;readySettled=true;officialSettled=false;
  const officialWait=deferred();
  const prevFetch=globalThis.fetch;
  t.after(()=>{globalThis.fetch=prevFetch;});
  const catalogJson={
    schema:'opendesk.official-tools.releases.v1',
    sourceRepository:'https://github.com/shopable-ai/opendesk-browser',
    apps:[{
      id:'opendesk/quick-notes',toolId:'quick-notes',kind:'sidebar-tool',installationPolicy:'optional',
      version:'1.0.0',packageTitle:'快速笔记',description:'记录内容',capabilities:['storage.local'],
      packagePath:'official-tools/quick-notes/quick-notes.opendesk-tool.json',
      bytes:123,sha256:'b'.repeat(64)
    }]
  };
  globalThis.fetch=async url=>{
    if(String(url).includes('official-tools/catalog.json'))
      return new Response(JSON.stringify(catalogJson),{status:200,headers:{'content-type':'application/json'}});
    throw new TypeError('offline');
  };
  const fOfficial=fixture(t,{
    apps:[],
    pages:{installed:[]},
    sidebarTools:{
      ...makeTools(),
      ready:Promise.resolve(),
      officialReady:officialWait.promise
    }
  });
  fOfficial.state.toolbarModel.onScope('available');
  await until(()=>fOfficial.row('app:quick-notes'));
  fOfficial.row('app:quick-notes').dispatch('click');
  await until(()=>fOfficial.state.detailModel?.actions?.some(a=>a.id==='install'));
  fOfficial.state.detailModel.actions.find(a=>a.id==='install').onClick({isTrusted:true});
  await new Promise(resolve=>setTimeout(resolve,15));
  assert.deepEqual(calls,[]);
  officialSettled=true;officialWait.resolve();
  await until(()=>calls.some(c=>c[0]==='openOfficialReview'));
  assert.deepEqual(calls,[['openOfficialReview','quick-notes']]);
});

test('webFeaturePresentation offers recovery onCheck for active blocked E_USER_SCRIPTS_UNAVAILABLE companions',async t=>{
  const sourceUtf8='async function main(){ return 1; }';
  const sourceHash=await digestUtf8(sourceUtf8);
  const pageRaw={
    format:'opendesk.page-install.v1',programId:'app.toc-companion',version:'1.0.0',title:'阅读目录',revision:1,
    entryFormat:'async-main',sourceUtf8,sourceHash,
    pageRules:{matches:['https://chatgpt.com/*'],excludeMatches:[],runAt:'document_end',allFrames:false,world:'USER_SCRIPT'}
  };
  const pageApp={
    ...app,format:SIDEBAR_TOOL_FORMAT_V2,id:'toc-companion',title:'阅读目录',
    capabilities:[...app.capabilities,'page.module'],requires:{browserSdk:'1.0.0'},
    contributes:{contextMenus:[]},pageModule:{...pageRaw,packageHash:await digest(pageRaw)}
  };
  const owner={toolId:pageApp.id,installEpoch:'toc-ep-1',packageHash:await sidebarToolPackageHash(pageApp)};
  let companionState={
    appOwner:owner,programId:pageApp.pageModule.programId,revision:pageApp.pageModule.revision,
    sourceHash:pageApp.pageModule.sourceHash,runtimeKind:'user-script',nativeState:'blocked',
    authorization:{status:'active',generation:1,installationId:'toc-inst'},ready:false,
    error:{code:'E_USER_SCRIPTS_UNAVAILABLE',message:'user scripts switch off'}
  };
  const checkCalls=[];
  const f=fixture(t,{
    apps:()=>[pageApp],
    enableRecords:{[pageApp.id]:true},
    installEpoch:{[pageApp.id]:'toc-ep-1'},
    pages:()=>({installed:[structuredClone(companionState)]}),
    userScripts:{async getScripts(){return [];}},
    onRequest:(name,payload)=>{
      if(name==='checkAppPage'){
        checkCalls.push(payload);
        companionState={...companionState,nativeState:'registered',ready:true,error:null};
        return {status:'verified',appOwner:owner,nativeState:'registered',ready:true};
      }
      throw Error('unexpected request: '+name);
    }
  });
  await until(()=>f.state.toolbarModel?.webFeatures?.rows?.some(r=>r.key==='app:toc-companion'));
  const beforeRow=f.state.toolbarModel.webFeatures.rows.find(r=>r.key==='app:toc-companion');
  assert.equal(beforeRow.state,'error');
  assert.equal(typeof beforeRow.onCheck,'function');
  beforeRow.onCheck({isTrusted:true},null);
  await until(()=>checkCalls.length===1&&f.state.toolbarModel?.webFeatures?.rows?.length===0);
  assert.deepEqual(checkCalls,[owner]);

  // Generic active blocked errors (e.g. E_PAGE_INSTALLATION) still omit onCheck.
  companionState={
    ...companionState,nativeState:'blocked',ready:false,error:{code:'E_PAGE_INSTALLATION',message:'bad registration'}
  };
  await f.ui.refresh();
  const errorRow=f.state.toolbarModel.webFeatures.rows.find(r=>r.key==='app:toc-companion');
  assert.equal(errorRow.state,'error');
  assert.equal(errorRow.onCheck,null);
});
