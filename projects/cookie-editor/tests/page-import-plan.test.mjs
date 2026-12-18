import test from 'node:test';
import assert from 'node:assert/strict';
import {isCookiePageImportDocument,planCookiePageImport,cookiePageImportReceiptResult} from '../trusted/page-import-plan.js';
import {createPanelToolIntent,validPanelToolIntent} from '../../../src/ui/sidebar-tools/panel-tool-intent.js';

const url='https://editor.example.test:8443/fixture?private=example#sample';
const origin=new URL(url).origin;
const fixture={name:'local_preference',value:'sample'};
const plan=rows=>planCookiePageImport(JSON.stringify(rows),url);

test('page success requires a complete verified or deliberately skipped native batch',()=>{
  const receipt={verified:1,results:[{verified:true},{skipped:true}]};
  assert.deepEqual(cookiePageImportReceiptResult(receipt,2),{outcome:'success',verified:1,skipped:1});
  assert.equal(cookiePageImportReceiptResult({...receipt,stopped:true},2).outcome,'failed');
  assert.equal(cookiePageImportReceiptResult({verified:1,results:[{verified:true},{code:'E_BROWSER'}]},2).outcome,'failed');
  assert.equal(cookiePageImportReceiptResult({verified:1,results:[{verified:true},{code:'E_OUTCOME_UNKNOWN'}]},2).outcome,'unknown');
  assert.deepEqual(cookiePageImportReceiptResult({verified:1,stopped:true,results:[{verified:true},{code:'E_CANCELLED'}]},3),
    {outcome:'failed',verified:1,skipped:0});
  assert.deepEqual(cookiePageImportReceiptResult({verified:1,stopped:true,results:[{verified:true},{code:'E_OUTCOME_UNKNOWN'}]},3),
    {outcome:'unknown',verified:1,skipped:0});
  for(const changed of [null,{...receipt,verified:2},{...receipt,results:[{verified:true}]},
    {...receipt,results:[{verified:true,skipped:true},{skipped:true}]}])
    assert.equal(cookiePageImportReceiptResult(changed,2).outcome,'unknown');
});

test('web JSON uses the current host, guarded writes and normal store',()=>{
  const result=plan({cookies:[fixture,{...fixture,path:'/preferences',secure:true}]});
  assert.equal(result.origin,origin);
  assert.equal(result.batch.url,origin+'/');
  assert.equal(result.batch.skipConflicts,true);
  assert.deepEqual(result.batch.cookies.map(({path})=>path),['/','/preferences']);
  for(const row of result.batch.cookies){
    assert.equal(row.ifAbsent,true);
    assert.equal(row.httpOnly,false);
    for(const key of ['domain','partitionKey','storeId'])assert.equal(Object.hasOwn(row,key),false);
  }
});

test('invalid, duplicate or out-of-scope rows reject the entire JSON',()=>{
  for(const row of [
    {domain:'elsewhere.test'}, {domain:'example.test'}, {domain:'.editor.example.test'},
    {hostOnly:false}, {httpOnly:true}, {partitionKey:null}, {storeId:'0'},
    {expirationDate:1}, {expirationDate:'253402300799'}, {value:'a;b'},
    {expirationDate:253402300799,session:true}, {path:'/../'}, {path:null},
    {sameSite:null}, {sameSite:''}, {sameSite:false}, {overwrite:true},
  ])assert.throws(()=>plan([fixture,{...fixture,name:'other',...row}]));
  assert.throws(()=>plan([fixture,fixture]));
  assert.throws(()=>plan([]));
  assert.throws(()=>plan(Array.from({length:21},(_,i)=>({...fixture,name:'entry'+i}))));
  assert.throws(()=>plan([{...fixture,value:'界'.repeat(3000)}]));
  assert.throws(()=>planCookiePageImport('not JSON',url));
  assert.throws(()=>planCookiePageImport(JSON.stringify([fixture]),'http://editor.example.test/'));
});

test('side panel locator keeps only a digest and requires the exact live document',()=>{
  const route=createPanelToolIntent({windowId:1,tabId:2,toolId:'cookie-editor',entry:'cookie-page-import',
    documentId:'01'.repeat(16),urlDigest:'02'.repeat(32),issuedAt:100});
  assert.equal(Object.hasOwn(route,'url'),false);
  assert.equal(validPanelToolIntent(route,{windowId:1,now:101}),true);
  assert.equal(validPanelToolIntent(route,{windowId:1,now:30_101}),false);
  assert.equal(validPanelToolIntent({...route,documentId:'invalid'},{windowId:1,now:101}),false);
  const page={status:'available',frameId:0,windowId:1,tabId:2,documentId:route.documentId,url,origin};
  const boundRoute={...route,url};
  assert.equal(isCookiePageImportDocument(page,boundRoute),true);
  for(const mismatch of [{url:origin+'/'},{windowId:3},{tabId:3},{documentId:'03'.repeat(16)},
    {frameId:1},{origin:'https://elsewhere.test'},{status:'resolving'}])
    assert.equal(isCookiePageImportDocument({...page,...mismatch},boundRoute),false);
});
