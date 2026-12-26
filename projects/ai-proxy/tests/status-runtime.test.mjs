import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
const bundled=await build({entryPoints:[new URL('../src/ui/Status.tsx',import.meta.url).pathname],bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',external:['react','react/jsx-runtime','../i18n/LocaleProvider']});
const localeBuild=await build({entryPoints:[new URL('../src/i18n/locale.ts',import.meta.url).pathname],bundle:true,write:false,platform:'node',format:'esm'});
const {translate}=await import(`data:text/javascript;base64,${Buffer.from(localeBuild.outputFiles[0].text).toString('base64')}`);
const nativeRequire=createRequire(import.meta.url),module={exports:{}};let locale='en';
runInNewContext(bundled.outputFiles[0].text,{exports:module.exports,module,require(name){return name==='../i18n/LocaleProvider'?{useI18n:()=>({locale,t:(key,params)=>translate(locale,key,params)})}:nativeRequire(name);}});
const {Status}=module.exports;
const status={desired:{mode:'rules'},managedIntent:false,control:'unknown',browserMode:null,applied:false,proxyError:'private://username:secret@host/?token=secret',probe:null,credentialRequired:false,statusErrorCode:'E_PREVIEW_READONLY',permission:null};
test('real status component explains SDK rejection in all locales and exposes only code and permission state',()=>{
 for(locale of ['zh-CN','en','zh-TW']){
  const html=renderToStaticMarkup(createElement(Status,{status,quiet:true}));
  assert.match(html,/E_PREVIEW_READONLY/);
  assert.doesNotMatch(html,/username|secret|private:|errGeneric/);
  assert.match(html,locale==='en'?/Local project debugging/:/本地/);
 }
});
test('actual permission values remain distinct from unconfirmed permission and never become a reachability claim',()=>{
 locale='en';
 for(const [permission,expected]of [[true,'Granted'],[false,'Not granted'],[null,'Unconfirmed']]){
  const html=renderToStaticMarkup(createElement(Status,{status:{...status,permission},quiet:false}));
  assert.ok(html.includes(expected));assert.doesNotMatch(html,/Connection verified|Reachable/);
 }
});

test('system routing guidance describes a possibility only for confirmed browser status',()=>{
 const system={...status,desired:{mode:'system'},control:'controllable_by_this_extension',browserMode:'system',
  permission:true,statusErrorCode:undefined,canStop:false,proxyError:null,pendingChanges:false};
 for(locale of ['zh-CN','zh-TW','en']){
  const hint=translate(locale,'apSystemRoutingHint');
  assert.match(hint,locale==='en'?/different (?:public |exit )?IP/i:/不同.*IP|IP.*不同/);
  const render=patch=>renderToStaticMarkup(createElement(Status,{status:{...system,...patch},quiet:true,profiles:[]}));
  assert.ok(render({}).includes(hint));
  for(const patch of [{permission:false},{control:'controlled_by_other_extensions'},{state:'unavailable'},
   {canStop:true},{pendingChanges:true},{stopFinalizationPending:true},{browserMode:'direct'},
   {browserMode:'fixed_servers'},{outcomeUnknown:true},{statusErrorCode:'E_TIMEOUT'},{proxyError:'error'}]){
   const html=render(patch);
   assert.ok(!html.includes(hint) && !html.includes(translate(locale,'apFollowingSystem')),JSON.stringify(patch));
  }
 }
});

test('a confirmed old route plus new saved changes is pending and names the old route in details',()=>{
 locale='en';
 const html=renderToStaticMarkup(createElement(Status,{status:{...status,statusErrorCode:undefined,proxyError:null,
  managedIntent:true,control:'controlled_by_this_extension',applied:true,pendingChanges:true,
  desired:{mode:'direct'},activeSelection:{mode:'rules'},browserMode:'rules'},quiet:true}));
 assert.match(html,/statusDot pending/);assert.doesNotMatch(html,/statusDot ok/);
 assert.ok(html.includes(translate(locale,'proxyPendingShort')));
 assert.ok(html.includes(translate(locale,'chromeStillUsingLastConfirmedMode',{mode:translate(locale,'websiteRules2')})));
});

test('pending changes to the active rules are distinguished from a pending route switch',()=>{
 const active={...status,statusErrorCode:undefined,proxyError:null,permission:true,
  managedIntent:true,control:'controlled_by_this_extension',applied:true,pendingChanges:true,
  activeSelection:{mode:'rules'},browserMode:'rules'};
 for(locale of ['zh-CN','en','zh-TW']){
  const render=mode=>renderToStaticMarkup(createElement(Status,{status:{...active,desired:{mode}},profiles:[],quiet:true}));
  const sameRoute=render('rules'),newRoute=render('direct');
  assert.ok(sameRoute.includes(translate(locale,'connectionPendingSavedChanges')));
  assert.ok(sameRoute.includes(translate(locale,'sideCurrentRoute')));
  assert.ok(!sameRoute.includes(translate(locale,'connectionPendingRoute',{route:translate(locale,'sideModeRules')})));
  assert.ok(newRoute.includes(translate(locale,'connectionPendingRoute',{route:translate(locale,'sideModeDirect')})));
 }
});

test('the quick sidebar separates a verified release from pending configuration cleanup',()=>{
 const released={...status,statusErrorCode:undefined,proxyError:null,permission:true,canStop:false,
  managedIntent:true,stopFinalizationPending:true,pendingChanges:true,desired:{mode:'direct'},
  control:'controllable_by_this_extension',browserMode:'system'};
 for(locale of ['zh-CN','en','zh-TW']){
  const render=(patch={},showStopFinalization=true)=>renderToStaticMarkup(createElement(Status,{
   status:{...released,...patch},profiles:[],quiet:true,showStopFinalization
  }));
  const release=translate(locale,'connectionStopReleased');
  const cleanup=translate(locale,'connectionStopFinalizationPending');
  const pendingRoute=translate(locale,'connectionPendingRoute',{route:translate(locale,'sideModeDirect')});
  const confirmed=render();
  assert.ok(confirmed.includes(release));
  assert.ok(confirmed.includes(cleanup));
  assert.ok(confirmed.includes(translate(locale,'sideCurrentRoute')));
  assert.ok(confirmed.includes(translate(locale,'popupModeSystem')));
  assert.ok(!confirmed.includes(pendingRoute));
  const unknown=render({control:'unknown',outcomeUnknown:true});
  assert.ok(unknown.includes(translate(locale,'apProxyStatusUnavailable')));
  assert.ok(unknown.includes(cleanup));
  assert.ok(!unknown.includes(release));
  assert.ok(!unknown.includes(pendingRoute));
  assert.ok(render({stopFinalizationPending:false}).includes(pendingRoute));
  assert.ok(render({},false).includes(pendingRoute));
 }
});

test('unclassified E_TOOL status failure offers a read retry without blaming configuration',()=>{
 for(locale of ['zh-CN','en','zh-TW']){
  const html=renderToStaticMarkup(createElement(Status,{status:{...status,statusErrorCode:'E_TOOL'},quiet:true}));
  assert.ok(html.includes(translate(locale,'apStatusReadFailedHelp')));
  assert.ok(!html.includes(translate(locale,'errGeneric')));assert.doesNotMatch(html,/username|secret/);
 }
});

test('an owned pending route reports verified system fallback and explicit recovery',()=>{
 const interrupted={...status,statusErrorCode:undefined,permission:true,browserMode:'system',
  managedIntent:true,control:'controllable_by_this_extension',canStop:true,outcomeUnknown:true};
 for(locale of ['zh-CN','en','zh-TW']){
  const render=patch=>renderToStaticMarkup(createElement(Status,{status:{...interrupted,...patch},quiet:true}));
  const html=render({});
  assert.ok(html.includes(translate(locale,'apRouteRecoveryNeeded')));
  assert.ok(html.includes(translate(locale,'apRouteRecoveryHelp')));
  assert.ok(!html.includes(translate(locale,'pendingRoutingAdvice')));
  for (const patch of [{permission:false},{control:'controlled_by_other_extensions'},
   {browserMode:null},{canStop:false},{statusErrorCode:'E_TOOL'}]) {
   assert.ok(!render(patch).includes(translate(locale,'apRouteRecoveryHelp')));
  }
 }
});

test('verified ownership without saved intent offers pause without claiming a stop already happened',()=>{
 const active={...status,statusErrorCode:undefined,permission:true,browserMode:'profile',
  control:'controlled_by_this_extension',canStop:true,outcomeUnknown:true};
 for(locale of ['zh-CN','en','zh-TW']){
  const html=renderToStaticMarkup(createElement(Status,{status:active,quiet:true}));
  assert.ok(html.includes(translate(locale,'proxyControlStillHeld')));
  assert.ok(html.includes(translate(locale,'proxyControlStillHeldHelp')));
  assert.doesNotMatch(html,/停止未完成|Stop incomplete/);
 }
});

test('quiet sidebar keeps normal running and paused cards compact while uncertain states retain details',()=>{
 locale='en';
 const confirmed={...status,proxyError:null,statusErrorCode:undefined,permission:true,
  control:'controlled_by_this_extension',managedIntent:true,applied:true,pendingChanges:false,
  outcomeUnknown:false,activeSelection:{mode:'profile'},desired:{mode:'profile'}};
 const running=renderToStaticMarkup(createElement(Status,{status:confirmed,compact:true,quiet:true}));
 assert.ok(running.includes(translate(locale,'connectionApplied')));
 assert.doesNotMatch(running,/r86StatusDetails/);
 const paused={...confirmed,control:'controllable_by_this_extension',managedIntent:false,applied:false};
 const idle=renderToStaticMarkup(createElement(Status,{status:paused,compact:true,quiet:true,labelOverride:'sideProxyPaused'}));
 assert.ok(idle.includes(translate(locale,'sideProxyPaused')));
 assert.doesNotMatch(idle,/r86StatusDetails/);
 for(const change of [
  {control:'controlled_by_other_extensions'},
  {outcomeUnknown:true,control:'unknown'},
  {statusErrorCode:'E_TOOL'},
  {permission:false},
  {credentialRequired:true},
  {pendingChanges:true}
 ]){
  const html=renderToStaticMarkup(createElement(Status,{status:{...confirmed,...change},compact:true,quiet:true}));
  assert.match(html,/r86StatusDetails/);
 }
});
