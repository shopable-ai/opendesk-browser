import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {projectTrustedInlineUpdates} from '../../src/ui/extension-center-model.js';

const hash='a'.repeat(64);
const makeRow=(id,version='1.0.0')=>({
  key:'app:'+id,id,kind:'app',title:id,installed:true,
  update:true,updateIdentity:{id,fromVersion:version,version:'1.1.0',
    source:'opendesk/'+id,sha256:hash}
});
const makeCandidate=(id,status='available')=>({
  kind:'sidebar-tool',id,status,version:'1.1.0',
  fromVersion:'1.0.0',source:'opendesk/'+id,sha256:hash,ignoredAt:null,
  requiresReview:true,newCapabilities:status==='review_required'?['browser.tabs']:[]
});
const state=(...records)=>({verified:true,records});

test('R4 0/1/3/10 candidates map only to the matching installed tool identity',()=>{
  for(const count of [0,1,3,10]){
    const rows=Array.from({length:10},(_,n)=>makeRow('tool-'+n));
    const records=Array.from({length:count},(_,n)=>makeCandidate('tool-'+n));
    const next=projectTrustedInlineUpdates(rows,state(...records),{promote:true});
    assert.equal(next.filter(row=>row.inlineUpdate).length,count);
    assert.deepEqual(next.slice(0,count).map(row=>row.id),
      Array.from({length:count},(_,n)=>'tool-'+n));
    assert.deepEqual(rows.map(row=>row.id),Array.from({length:10},(_,n)=>'tool-'+n),
      'a presentation sort never mutates Registry input');
  }
});
test('R4 rejects ambiguous, applied and changed release identities',()=>{
  const row=makeRow('tool-one'),valid=makeCandidate('tool-one');
  const cases=[
    state({...valid,status:'applied'}),
    state({...valid,requiresReview:false}),
    state({...valid,source:'opendesk/tool-other'}),
    state({...valid,sha256:'b'.repeat(64)}),
    state({...valid,fromVersion:'0.9.0'}),
    state(valid,{...valid,version:'1.2.0'}),
    state({...valid,status:'review_required',newCapabilities:[]}),
    state({...valid,status:'available',newCapabilities:['browser.tabs']})
  ];
  for(const snapshot of cases)
    assert.equal(projectTrustedInlineUpdates([row],snapshot)[0].inlineUpdate,null);
});
test('reminder choices never remove a still-applicable manual update',()=>{
  const row=makeRow('tool-one'),valid=makeCandidate('tool-one');
  for(const preferences of [{ignoredAt:123},{viewedAt:123},{dismissedAt:123},
    {snoozeUntil:999999},{ignoredAt:123,viewedAt:123,dismissedAt:123}]){
    const projected=projectTrustedInlineUpdates([row],state({...valid,...preferences}))[0];
    assert.equal(projected.inlineUpdate?.label,'更新');
    assert.equal(projected.inlineUpdate.disabled,false);
  }
});
test('temporary verification and UNKNOWN keep a visible disabled entry without permitting review',()=>{
  const row=makeRow('tool-one'),valid=makeCandidate('tool-one','review_required');
  for(const snapshot of [{verified:false,records:[valid]},state({...valid,status:'unknown'})]){
    const projected=projectTrustedInlineUpdates([row],snapshot)[0];
    assert.equal(projected.inlineUpdate?.label,'审阅');
    assert.equal(projected.inlineUpdate.disabled,true);
    assert.ok(projected.inlineUpdate.reason);
  }
  assert.equal(projectTrustedInlineUpdates([row],state(valid))[0].inlineUpdate.disabled,false);
  assert.equal(projectTrustedInlineUpdates([{...row,updateIdentity:null}],state(valid))[0].inlineUpdate,null,
    'a confirmed installed version/source change still invalidates the old entry');
});
test('R4 new capabilities ask for explicit review, ordinary update remains a separate action',()=>{
  const row=makeRow('tool-one'),safe=makeCandidate('tool-one'),
    permissions=makeCandidate('tool-one','review_required');
  assert.equal(projectTrustedInlineUpdates([row],state(safe))[0].inlineUpdate.label,'更新');
  assert.equal(projectTrustedInlineUpdates([row],state(permissions))[0].inlineUpdate.label,'审阅');
  assert.equal(projectTrustedInlineUpdates([{...row,updateIdentity:null}],state(safe))[0].inlineUpdate,null);
});
test('R4 search/filter projection preserves original order when promotion disabled',()=>{
  const rows=[makeRow('tool-c'),makeRow('tool-a'),makeRow('tool-b')];
  const viewed=projectTrustedInlineUpdates(rows,state(makeCandidate('tool-b')));
  assert.deepEqual(viewed.map(row=>row.id),['tool-c','tool-a','tool-b']);
});

test('verified online candidate binds installed bytes without needing its version in the bundled catalog',()=>{
  const installed={key:'app:tool-one',id:'tool-one',kind:'app',installed:true,
    updateIdentity:null,installedUpdateIdentity:{id:'tool-one',version:'1.0.0',sha256:'d'.repeat(64)}};
  const updateSource={sourceId:'opendesk-official',kind:'sidebar-tool',channel:'stable',origin:'https://market.example'};
  const online={...makeCandidate('tool-one'),updateSource,fromSha256:'d'.repeat(64),
    sourceReviewRequired:true,status:'review_required'};
  const projected=projectTrustedInlineUpdates([installed],state(online))[0];
  assert.equal(projected.inlineUpdate.label,'审阅');
  assert.equal(projected.inlineUpdate.disabled,false);
  for(const bad of [{fromSha256:'e'.repeat(64)},{fromVersion:'0.9.0'},
    {updateSource:{...updateSource,sourceId:'other'}},{source:'opendesk/other-tool'}]){
    assert.equal(projectTrustedInlineUpdates([installed],state({...online,...bad}))[0].inlineUpdate,null);
  }
  for(const reason of ['browser_update_required','compatibility_unknown','withdrawn','not_listed']){
    const blocked=projectTrustedInlineUpdates([installed],state({...online,status:'unknown',eligibilityReason:reason}))[0];
    assert.equal(blocked.inlineUpdate.disabled,true);assert.ok(blocked.inlineUpdate.reason);
  }
  assert.equal(projectTrustedInlineUpdates([installed],{verified:false,records:[online]})[0].inlineUpdate.disabled,true);
});

test('a historical not-listed candidate does not hide the single current online release',()=>{
  const installed={key:'app:tool-one',id:'tool-one',kind:'app',installed:true,
    installedUpdateIdentity:{id:'tool-one',version:'1.0.0',sha256:'d'.repeat(64)}};
  const current={...makeCandidate('tool-one'),fromSha256:'d'.repeat(64),
    updateSource:{sourceId:'opendesk-official',kind:'sidebar-tool',channel:'stable',origin:'https://market.example'}};
  const historical={...current,version:'1.0.1',status:'unknown',eligibilityReason:'not_listed'};
  const projected=projectTrustedInlineUpdates([installed],state(historical,current))[0];
  assert.equal(projected.inlineUpdate.record.version,'1.1.0');
  assert.equal(projected.inlineUpdate.disabled,false);
});


test('update history UI is removed while verified update status remains available',async()=>{
  const read=path=>readFile(new URL(path,import.meta.url),'utf8');
  const [tools,shell,notice,service,state,main]=await Promise.all([
    read('../../src/ui/react/tabs/tools.tsx'),
    read('../../src/ui/react/app-shell.tsx'),
    read('../../src/ui/react/components/update-notice.tsx'),
    read('../../src/platform/chrome/update-notice-service.js'),
    read('../../src/platform/chrome/update-notice-state.js'),
    read('../../src/ui/react/main.tsx')
  ]);
  assert.doesNotMatch(tools,/extension-center-update-history|更新记录与提醒设置|updateCenter/);
  assert.doesNotMatch(shell,/UpdateNoticeSlot|openUpdateHistory|onUpdateHistory|updateCenter=/);
  assert.doesNotMatch(notice,/UpdateNoticeSlot|提醒设置|更新历史/);
  assert.match(notice,/export function useUpdateNoticeController/);
  assert.doesNotMatch(service,/message\\.kind===['"]set-mode['"]/);
  assert.doesNotMatch(state,/export function setNoticePreference/);
  assert.match(state,/export function updateNoticeSnapshot/);
  assert.doesNotMatch(main,/update-notice\\.css|updateNoticeCSS/);
});
