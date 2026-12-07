// Maintainer action after the real Browser has installed and approved the pin.
// Provider credentials travel in memory over SSH stdin to a 0600 server file.
import {readFile,lstat} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import https from 'node:https';
import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {verifyTaskPackage} from '../../../src/platform/tasks/contract.js';
import {readFixedDemoTaskPackage,taskPin,defaultTaskPackage} from './task-package.mjs';

const {values:options}=parseArgs({args:process.argv.slice(2),options:{
  executor:{type:'string'},'login-file':{type:'string'},package:{type:'string'},
  'search-package':{type:'string'},'replace-binding':{type:'string'},'allow-result':{type:'boolean'},
}});
const {executor:executorId,'login-file':loginFile,'search-package':searchFile,
  'replace-binding':expectedBindingId,'allow-result':allowResult=false}=options;
const paired=searchFile!==undefined;
if(!executorId||!loginFile||!/^[-a-f0-9]{36}$/.test(executorId)||
    (paired&&(!searchFile||expectedBindingId!==undefined)))
  throw Error('Usage: node examples/cloud-control/mac24dev-demo/bind-provider.mjs --executor <real-id> --login-file <private-json> [--package <reviewed-fixed-package>] [--replace-binding <current-binding-id> | --search-package <reviewed-search-package>] [--allow-result]');
const root=resolve(new URL('../../..',import.meta.url).pathname);
async function privateJson(file){
  const s=await lstat(file);
  if(!s.isFile()||s.isSymbolicLink()||(s.mode&0o777)!==0o600)throw Error('PRIVATE_FILE_MODE_REQUIRED');
  return JSON.parse(await readFile(file,'utf8'));
}
async function local(path,body,credential,base='http://127.0.0.1:43112'){
  const r=await fetch(base+path,{method:'POST',redirect:'error',signal:AbortSignal.timeout(10000),
    headers:{'content-type':'application/json',...(credential?{authorization:credential}:{})},body:JSON.stringify(body)});
  const v=await r.json();if(!r.ok||v.error||v.code!==undefined&&v.code!==1000)throw Error('AUTHENTICATED_REQUEST_REJECTED');
  return v.code===1000?v.data:v;
}
const remoteScript=await readFile(new URL('./update-binding.py',import.meta.url),'utf8');
async function remote(binding){
  return new Promise((yes,no)=>{
    // Script is fixed; secrets and identifiers are never interpolated in shell.
    const encoded=Buffer.from(remoteScript).toString('base64');
    const command=`python3 -c 'import base64;exec(base64.b64decode("${encoded}"))'`;
    const p=spawn('/usr/bin/ssh',['-o','BatchMode=yes','-o','ConnectTimeout=10','mac24dev',command],{stdio:['pipe','pipe','pipe']});
    let output='';p.stdout.on('data',v=>{output+=v;if(output.length>1000)p.kill();});p.stderr.resume();
    const timeout=setTimeout(()=>p.kill(),15000);
    p.once('error',()=>{clearTimeout(timeout);no(Error('SERVER_BIND_FAILED'));});
    p.once('exit',code=>{clearTimeout(timeout);code===0?yes(output.trim()):no(Error('SERVER_BIND_FAILED_OR_ALREADY_BOUND'));});
    p.stdin.end(JSON.stringify(binding));
  });
}
// Validate the selected immutable packages before login or issuing any Client.
const defaultFormFile=paired?new URL('./form-fill.v1.0.2.opendesk-task.json',import.meta.url):defaultTaskPackage;
const formFile=options.package===undefined?defaultFormFile:resolve(options.package);
const pkg=await readFixedDemoTaskPackage(formFile);
const pin=taskPin(pkg);
const pins=[pin];
if(paired){
  if(pin.version!=='1.0.2')throw Error('PAIRED_FORM_PACKAGE_REQUIRED');
  const search=taskPin(await verifyTaskPackage(JSON.parse(await readFile(resolve(searchFile),'utf8'))));
  if(search.taskId!=='sample.modern-search'||search.version!=='1.1.0'||
      search.manifestHash!=='ffc8a2e9f27fc18fa0da931b1e6fcf58d25af3af295450a54d6e6d0dad11fd17'||
      search.sourceHash!=='73ac525a6fff40f0d3f7ed53e9001598e1a9ff06c7060ad91f9d3795835f8a62')
    throw Error('REVIEWED_SEARCH_PACKAGE_REQUIRED');
  pins.push(search);
}
const login=await privateJson(resolve(loginFile));
const authenticated=await local('/app/user/login/loginSimple',{username:login.username,password:login.password},null,'http://127.0.0.1:38001');
const personResponse=await fetch('http://127.0.0.1:38001/app/user/info/person',{headers:{authorization:authenticated.token},redirect:'error'});
const person=await personResponse.json();if(person.code!==1000||person.data.id!==login.userId)throw Error('USER_MISMATCH');
const devices=await local('/app/operate/device/list',{},authenticated.token,'http://127.0.0.1:38001');
if(!devices.some(d=>d.id===login.deviceId))throw Error('OWNED_DEVICE_REQUIRED');
const bindingRequest={...(paired?{taskPins:pins}:{taskPin:pin}),
  userId:person.data.id,deviceId:login.deviceId,expectedBindingId:expectedBindingId??null};
await remote({...bindingRequest,checkOnly:true});
const admin=await privateJson(resolve(root,'.local/cloud-control/admin.json'));
const observed=await local('/admin/state',{},'Bearer '+admin.adminToken);
if(observed.providerId!=='9c4f182d-7a5f-403d-9b4d-c2144ef35e5b'||!observed.executors[executorId])throw Error('REAL_PAIRED_EXECUTOR_REQUIRED');
const grant=await local('/admin/client-grant',{executorId,tasks:pins,allowResult},'Bearer '+admin.adminToken);
let bindingAttempted=false;
try{
  const ca=await readFile(resolve(root,'.local/cloud-control/mac24dev-demo-cert.pem'));
  const scope=await new Promise((yes,no)=>{
    const q=https.request('https://127.0.0.1:43113/v1/client-scope',{method:'POST',ca,rejectUnauthorized:true,
      headers:{'content-type':'application/json',authorization:'Bearer '+grant.credential}},res=>{
      let text='';res.on('data',v=>{text+=v;if(text.length>65536)q.destroy();});
      res.on('end',()=>{try{if(res.statusCode!==200)throw Error();yes(JSON.parse(text));}catch{no(Error('SCOPE_CHECK_FAILED'));}});
      res.on('error',()=>no(Error('SCOPE_CHECK_FAILED')));
    });q.on('error',()=>no(Error('SCOPE_CHECK_FAILED')));q.setTimeout(8000,()=>q.destroy());q.end('{}');
  });
  if(scope.providerId!==observed.providerId||scope.executorId!==executorId||scope.clientId!==grant.clientId||
      typeof scope.grantId!=='string'||!scope.grantId||scope.allowResult!==allowResult||
      !Array.isArray(scope.tasks)||scope.tasks.length!==pins.length||!pins.every(expected=>{
        const keys=Object.keys(expected);
        return scope.tasks.some(actual=>actual&&Object.keys(actual).length===keys.length&&
          keys.every(key=>actual[key]===expected[key]));
      }))throw Error('FIXED_SCOPE_REQUIRED');
  const binding={bindingId:randomUUID(),userId:person.data.id,deviceId:login.deviceId,executorId,
    clientId:scope.clientId,grantId:scope.grantId,clientToken:grant.credential};
  bindingAttempted=true;
  try{
    await remote({...bindingRequest,binding});
  }catch{
    // A lost SSH response may follow a committed atomic replacement. Read back
    // that exact binding; never retry the write or revoke a possibly bound Client.
    await remote({...bindingRequest,binding,verifyOnly:true});
  }
  console.log(JSON.stringify({bound:true,bindingId:binding.bindingId,userId:binding.userId,deviceId:binding.deviceId,
    executorId,clientId:binding.clientId,...(paired?{taskPins:pins}:{taskId:pin.taskId,version:pin.version}),allowResult:scope.allowResult}));
}catch(error){
  if(bindingAttempted)throw Error('BIND_OUTCOME_UNKNOWN_RECONCILE_ORIGINAL_BINDING');
  await local('/admin/client-revoke',{clientId:grant.clientId},'Bearer '+admin.adminToken).catch(()=>{});
  throw Error('BIND_FAILED_NEW_CLIENT_REVOKED_OR_REQUIRES_RECONCILIATION');
}
