// Component evidence only: no browser profile, installed extension or service is mutated.
import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {resolveMarketChannel,marketExternalConnectable} from '../../scripts/market-channel.mjs';
import * as origins from '../../src/marketplace/lan-origin.js';
import {loadMarketChannel,validateMarketSender} from '../../src/marketplace/external.js';
import {createMarketDiscoveryRegistration,installMarketRelay,MARKET_INTENT_PROTOCOL,
  MARKET_BRIDGE_REQUEST_EVENT} from '../../src/marketplace/market-web-intent.js';
import {validateDeclaredMarketInstall} from '../../src/marketplace/discovery.js';
import {readQuickInstallNavigation} from '../../src/marketplace/quick-install-navigation.js';

const origin='http://192.168.28.244:43136';
const extensionId='nclbdhaenlgemeljnnieohoaneebplod';
const acquireUrl='https://chromewebstore.google.com/detail/graydove/'+extensionId;
const source=production=>({schema:'opendesk.market.channel-source.v1',protocol:MARKET_INTENT_PROTOCOL,
  production,development:{origin:'http://127.0.0.1:43132',extensionId:null}});
const policy=(overrides={})=>({schema:'opendesk.market.channel.v1',mode:'production',
  protocol:MARKET_INTENT_PROTOCOL,enabled:true,discovery:'runtime-v1',origin,extensionId,acquireUrl,...overrides});
const runtime={id:extensionId,getURL:path=>'chrome-extension://'+extensionId+'/'+path};
const load=channel=>loadMarketChannel({runtime},async()=>Response.json(channel));
const neighbors=['http://192.168.28.245:43136','http://192.168.28.244:43137',
  'http://10.0.0.5:43136','http://127.0.0.1:43136','http://127.0.0.1','http://localhost',
  'http://192.168.28.244','http://[::1]','http://[fd12::5]:8080','https://market.opendesk.io:444'];
const invalidOrigins=['http://8.8.8.8:43136','http://market.opendesk.io:43136','http://[2001:db8::1]',
  'http://192.168.28.244:0','http://localhost:0',
  'http://172.15.0.1:43136','http://172.32.0.1:43136','http://169.254.1.1:43136',
  'http://user:pass@192.168.28.244:43136',origin+'/',origin+'/apps/',
  origin+'?install=1',origin+'#install','ftp://market.opendesk.io'];

test('production enables discovery without a site origin or store link',()=>{
  for(const metadata of [{origin:null,acquireUrl:null},{origin,acquireUrl:null},{origin:null,acquireUrl}]){
    const built=resolveMarketChannel({mode:'production',env:{},source:source(metadata)});
    assert.deepEqual(built,policy({...metadata,extensionId:null}));
    assert.equal(marketExternalConnectable(built),undefined);
  }
  for(const value of invalidOrigins)
    assert.throws(()=>resolveMarketChannel({mode:'production',env:{},source:source({origin:value,acquireUrl})}),value);
  assert.throws(()=>resolveMarketChannel({env:{},source:source({origin,acquireUrl:'https://other.invalid/'})}),/acquisition link/);
});

test('production binds the runtime extension ID even without deployment metadata',async()=>{
  for(const defaultOrigin of [origin,null,...neighbors])
    assert.deepEqual(await load(policy({origin:defaultOrigin,extensionId:null})),policy({origin:defaultOrigin}));
  for(const overrides of [{extensionId},{extensionId:'runtime-v1'},{discovery:'unknown'},
    {origin:'http://public.invalid:43136'},{enabled:false}])
    await assert.rejects(load(policy({extensionId:null,...overrides})),{code:'E_CHANNEL'});
});

test('production discovery admits HTTPS and local HTTP without pinning one host or port',()=>{
  const registration=createMarketDiscoveryRegistration(policy({origin:null}));
  assert.equal(registration.enabled,true);
  assert.equal(registration.advertiseId,true);
  for(const value of [origin,...neighbors])assert.equal(registration.isApprovedOrigin(value),true,value);
  for(const value of [...invalidOrigins,'null','',null]){
    assert.equal(origins.isApprovedMarketOrigin(value,policy()),false,String(value));
    assert.equal(registration.isApprovedOrigin(value),false,String(value));
  }
});

test('production relay forwards only declared protocol requests targeting its own extension',()=>{
  // Minimal EventTarget surface for the existing relay API, not an alternate installer harness.
  for(const value of [origin,...neighbors,invalidOrigins[0]]){
    const page=new EventTarget(),sent=[];
    Object.assign(page,{top:page,location:{origin:value},
      CustomEvent:class extends Event{constructor(type,options){super(type);this.detail=options.detail;}},
      document:{head:{querySelectorAll:selector=>selector==='meta[name="opendesk"]'
        ?[{content:MARKET_INTENT_PROTOCOL}]:[]}}});
    const dispose=installMarketRelay(policy(),page,{...runtime,sendMessage(envelope,reply){
      sent.push(envelope);reply({ok:true,protocol:MARKET_INTENT_PROTOCOL,status:'CONNECTED'});
    }});
    const dispatch=targetExtensionId=>page.dispatchEvent(new page.CustomEvent(MARKET_BRIDGE_REQUEST_EVENT,
      {detail:JSON.stringify({protocol:MARKET_BRIDGE_REQUEST_EVENT,requestId:randomUUID(),
        targetExtensionId,message:{protocol:MARKET_INTENT_PROTOCOL,action:'PROBE'}})}));
    dispatch('a'.repeat(32));
    assert.equal(sent.length,0,'another extension target is never forwarded');
    dispatch(extensionId);
    assert.equal(sent.length,value===invalidOrigins[0]?0:1,value);
    if(sent.length)assert.equal(sent[0].targetExtensionId,extensionId);
    dispose();
  }
});

test('production sender validation pins both native extension identity and the exact market document origin',async()=>{
  const url=origin+'/apps/opendesk/markdown-workbench/versions/1.0.8/?install=1';
  const sender={id:extensionId,url,origin,frameId:0,documentId:'1'.repeat(32),
    documentLifecycle:'active',tab:{id:7,incognito:false}};
  const api={runtime,tabs:{get:async()=>({id:7,url,incognito:false})},
    webNavigation:{getFrame:async()=>({documentId:sender.documentId,parentFrameId:-1,
      documentLifecycle:'active',url})}};
  assert.equal(await validateMarketSender(api,sender,policy(),true,{exactUrl:true}),origin);
  for(const value of neighbors)
    await assert.rejects(validateMarketSender(api,{...sender,origin:value,url:value+'/install/'},policy(),true),{code:'E_DOCUMENT'});
  await assert.rejects(validateMarketSender(api,{...sender,id:undefined},policy()),{code:'E_SENDER'});
  await assert.rejects(validateMarketSender({...api,runtime:{...runtime,id:'a'.repeat(32)}},
    sender,policy(),true),{code:'E_EXTENSION_ID'});
  await assert.rejects(validateMarketSender(api,sender,policy({enabled:false}),true),{code:'E_CHANNEL_DISABLED'});
});

test('LAN source admission does not loosen fixed app/version and release-digest input boundaries',()=>{
  const release={id:'opendesk/markdown-workbench',toolId:'markdown-workbench',
    kind:'sidebar-tool',version:'1.0.8',sha256:'a'.repeat(64)};
  const install=origin+'/install/'+release.id+'/versions/1.0.8/';
  const parsed=validateDeclaredMarketInstall(install,'https://docs.opendesk.io/',policy(),[release]);
  assert.deepEqual(parsed.subject,{kind:'app',marketId:release.id,version:'1.0.8'});
  assert.equal(validateDeclaredMarketInstall(install.replace(origin,neighbors[0]),'https://docs.opendesk.io/',
    policy({origin:null}),[release]).subject.version,'1.0.8');
  for(const value of [install.replace('1.0.8','1.0.9'),install+'?approved=1',
    install.replace(origin,invalidOrigins[0])])
    assert.throws(()=>validateDeclaredMarketInstall(value,'https://docs.opendesk.io/',policy(),[release]));
  assert.throws(()=>validateDeclaredMarketInstall(install,'https://docs.opendesk.io/',policy(),[]),{code:'E_DISCOVERY_RELEASE'});
  const quick=origin+'/apps/'+release.id+'/versions/1.0.8/?install=1';
  assert.deepEqual(readQuickInstallNavigation(quick,release.sha256).subject,parsed.subject);
  assert.equal(readQuickInstallNavigation(quick,'invalid'),null);
  assert.equal(readQuickInstallNavigation(quick.replace('?install=1','?approved=1'),release.sha256),null);
  assert.equal(readQuickInstallNavigation(quick.replace('/versions/1.0.8',''),release.sha256),null);
});
