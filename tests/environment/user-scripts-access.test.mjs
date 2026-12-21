import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectUserScriptsAccess, userScriptsSettingsURL, openUserScriptsSettings} from '../../src/ui/user-scripts-access.js';
const runtime={getManifest:()=>({permissions:['userScripts']})};

test('read-only User Scripts probe distinguishes missing, disabled and available native APIs', async () => {
  assert.equal(await inspectUserScriptsAccess({}),false);
  await assert.rejects(inspectUserScriptsAccess({},{confirmSwitch:true}),{code:'E_USER_SCRIPTS_UNAVAILABLE'});
  await assert.rejects(inspectUserScriptsAccess({runtime,userScripts:{getScripts:async()=>[]}},{confirmSwitch:true}),
    {code:'E_USER_SCRIPTS_UNAVAILABLE'});
  let calls = 0, enabled = false;
  const scripts={getScripts:async()=>{calls++;return [];},execute:()=>assert.fail('never execute')};
  const api={runtime,get userScripts(){return enabled?scripts:undefined;}};
  assert.equal(await inspectUserScriptsAccess(api,{confirmSwitch:true}),false);
  enabled=true;
  assert.equal(await inspectUserScriptsAccess(api),true);
  scripts.getScripts=async()=>{calls++;return {};};
  await assert.rejects(inspectUserScriptsAccess(api),{code:'E_USER_SCRIPTS_NATIVE'});
  assert.equal(calls,2);
});

test('extension-settings URL accepts only a genuine Chrome extension identifier', () => {
  assert.equal(userScriptsSettingsURL({runtime:{id:'a'.repeat(32)}}), 'chrome://extensions/?id='+'a'.repeat(32));
  for (const id of ['abc', 'x'.repeat(32), '../bad', 'a'.repeat(32)+'&x=1'])
    assert.equal(userScriptsSettingsURL({runtime:{id}}), null);
  assert.equal(userScriptsSettingsURL({}), null);
});

test('settings opens its own details in the requested window and preserves native failures', async () => {
  const calls=[],tab={id:7};
  const api={runtime:{id:'a'.repeat(32)},tabs:{create:async options=>{calls.push(options);return tab;}}};
  assert.equal(await openUserScriptsSettings(api),tab);
  assert.equal(await openUserScriptsSettings(api,{windowId:3}),tab);
  assert.deepEqual(calls,[{url:'chrome://extensions/?id='+api.runtime.id},
    {url:'chrome://extensions/?id='+api.runtime.id,windowId:3}]);
  api.runtime.id='invalid';
  await assert.rejects(openUserScriptsSettings(api),{code:'E_EXTENSION_ID'});
  assert.equal(calls.length,2,'invalid identities never open a tab');
  api.runtime.id='b'.repeat(32);
  const failure=new Error('window was closed');
  api.tabs.create=async()=>{throw failure;};
  await assert.rejects(openUserScriptsSettings(api),error=>error===failure);
});

test('Chrome retained namespace after user-scripts revocation remains unavailable', async () => {
  const api={runtime,userScripts:{getScripts(){throw Error("'userScripts.getScripts' is not available in this context.");},
    execute:()=>assert.fail('must not execute')}};
  assert.equal(await inspectUserScriptsAccess(api),false);
});

test('unexpected native read failures retain their cause instead of requesting the switch', async () => {
  for (const error of [Object.assign(Error('quota exceeded'), {code:'E_QUOTA'}), Error('Extension context invalidated.')]) {
    const api={userScripts:{getScripts:async()=>{throw error;},execute:()=>assert.fail('must not execute')}};
    await assert.rejects(inspectUserScriptsAccess(api), e=>e.code===(error.code||'E_USER_SCRIPTS_NATIVE') && e.message===error.message);
  }
});
