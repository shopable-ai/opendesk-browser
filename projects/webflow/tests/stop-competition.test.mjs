import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {fakeBuiltinSource} from '../../../tests/environment/builtin-support.mjs';
import {createTaskAcceptanceStorage} from '../../../src/development/task-acceptance-storage.js';
import {createRunContext} from '../../../src/framework/context.js';
import {decodeValue as controlValue} from '../../../src/framework/control/value.js';
import {builtinIdentity} from '../../../src/libs/identity.js';
import {createChatGPTBridgeTriggerLedger} from '../../../src/native-agent/chatgpt-bridge-trigger-gate.js';
import {CHATGPT_TASK_PROFILE} from '../../../src/page-events/web-task-contract.js';
import {createRunAuthority} from '../../../src/platform/host/authority.js';
import {decodeValue,encodeValue} from '../../../src/platform/page-port/codec.js';
import {CONTRACT_HASH,CONTRACT_VERSION} from '../../../src/platform/protocol.js';
import {PACKAGED_TASK_RESOURCES} from '../../../src/platform/tasks/builtin-releases.js';
import {ensureBuiltinTasks} from '../../../src/platform/tasks/service.js';
import {installPackagedPageSession} from '../../../src/scripting/packaged/page-session.js';
import pkg from '../../../task-packs/chatgpt.conversation.create/releases/chatgpt.conversation.create.0.2.3.opendesk-task.json' with {type:'json'};

const {taskId,version}=pkg.manifest;
const release=PACKAGED_TASK_RESOURCES.find(row=>row.taskId===taskId&&row.version===version);
const root='https://chatgpt.com/';
function area(){
  const data={};
  return {get:async key=>({[key]:structuredClone(data[key])}),set:async value=>Object.assign(data,structuredClone(value))};
}

// The local submit event and the Host's click ACK are independently observable.
function localPage(t){
  const dom=new JSDOM('<form><textarea id="prompt-textarea"></textarea><button type="submit" data-testid="send-button">Send</button></form>',{url:root});
  const {document}=dom.window;
  dom.window.HTMLElement.prototype.getBoundingClientRect=()=>({left:10,top:10,width:130,height:28,right:140,bottom:38});
  const counts={fills:0,submits:0};
  document.addEventListener('input',()=>counts.fills++);
  document.addEventListener('submit',event=>{event.preventDefault();counts.submits++;});
  const id='offline-stop',getURL=path=>'chrome-extension://'+id+'/'+path;
  const sender={id,url:getURL('sidepanel.html'),documentId:'stop-panel',frameId:0,tab:{id:1,incognito:false}};
  let listener,tab,documentId;
  const event={addListener(){},removeListener(){}};
  const runtime={id,getURL,getContexts:async()=>[{tabId:1,frameId:0,documentId:sender.documentId,documentUrl:sender.url}],
    onMessage:{addListener(fn){listener=fn;},removeListener(){}}};
  const session=installPackagedPageSession({api:{runtime},document,packageURLs:[]});
  t.after(()=>{session.dispose();dom.window.close();});
  const ack=Promise.withResolvers(),pending=Promise.withResolvers();
  const api={runtime,permissions:{contains:async()=>true,onRemoved:event},storage:{local:area(),session:area()},
    webNavigation:{onCommitted:event,onHistoryStateUpdated:event,getAllFrames({tabId},reply){
      const frames=tabId===2&&tab?[{frameId:0,documentId,url:tab.url,documentLifecycle:'active'}]:[];
      return reply?reply(frames):Promise.resolve(frames);
    }},tabs:{onRemoved:event,get:async()=>tab,create:async options=>{
      documentId='bootstrap';tab={id:2,windowId:7,incognito:false,...options};return tab;
    },update:async(id,options)=>{assert.equal(options.url,root);documentId='target-b';tab.url=root;return tab;},
    remove:async()=>{tab=null;},sendMessage(tabId,message,options,reply){
      assert.equal(tabId,2);
      assert.equal(options.documentId,'target-b');
      const op=message.envelope?.operation;
      const click=op?.method==='locatorCommit'&&controlValue(op.args)[1].action==='click';
      listener(message,{id},answer=>{
        if(!click)return reply(answer);
        pending.resolve();
        void ack.promise.then(()=>reply(answer));
      });
    }}};
  return {api,sender,counts,ack,pending,editor:document.querySelector('textarea')};
}

for(const phase of ['before-claim','stop-first','submit-first','revoke-before-ack']){
  test('UI12 0.2.3 true + none / '+phase,{timeout:10000},async t=>{
    const {api,sender,counts,ack,pending,editor}=localPage(t);
    const storage=createTaskAcceptanceStorage();
    t.after(()=>storage.close());
    const rows=name=>storage.transaction([name],'readonly',tx=>tx.all(name));
    const authority=createRunAuthority({api,storage,session:crypto.randomUUID(),loadBuiltin:async()=>fakeBuiltinSource,
      taskReleases:{defaults:[],optional:[]}});
    await authority.registerHost({hostInstanceId:'stop-host',claimedContractVersion:CONTRACT_VERSION,claimedContractHash:CONTRACT_HASH},sender);
    await ensureBuiltinTasks({storage,namespace:'tool:'+api.runtime.id,environment:builtinIdentity(fakeBuiltinSource),
      defaultReleases:[],optionalReleases:[release],loadBuiltinTask:async()=>pkg});
    await authority.installTask({taskId,version,manifestHash:release.manifestHash,expectedInstalledVersion:null,
      expectedGeneration:null,expectedInstallationId:null},sender);
    const {manifest,taskId:installedId,...installation}=await authority.resolveInstalledTask({taskId},sender);
    assert.equal(installedId,taskId);
    const ledger=createChatGPTBridgeTriggerLedger({storage:api.storage.local,revocationStorage:api.storage.session,idbStorage:storage});
    const source={tabId:4,documentId:'offline-a',url:root+'c/'+crypto.randomUUID()};
    const args={prompt:'UI12\n\n受控本地表单',send:true},returnMode='none',candidateId=crypto.randomUUID();
    const scope={taskId,args,returnMode,installation,sourceOrigin:'https://chatgpt.com',targetUrl:root};
    const candidate={candidateId,turnKey:'turn-stop',answerKey:'answer-stop',text:JSON.stringify({
      protocol:'webflow.task.intent.v2',taskId,args,returnMode,candidateId})};
    const {requestId}=await ledger.admitWebTask({source,site:CHATGPT_TASK_PROFILE,...scope,candidate,manifest,allowPending:true,
      originalAAnchorMessageId:'offline-user',invocation:{accountScope:'offline-account',officialUserMessageId:'offline-user',
        officialAssistantMessageId:'offline-assistant'}});
    await ledger.approveV2Pending({source,requestId,candidate,scope,manifest});
    await ledger.armWebTask(requestId,source);
    const claim=()=>ledger.claimWebTask({documentId:sender.documentId,verify:async()=>()=>{}});
    const inspect=()=>ledger.inspectWebTask(requestId);
    if(phase==='before-claim')await ledger.revokeRequest({source,requestId});
    const claimed=await claim();
    if(phase==='before-claim'){
      assert.equal(claimed,null);
      assert.equal((await inspect()).status,'revoked');
      assert.equal((await rows('runs')).filter(row=>row.requestId===requestId).length,0);
      assert.deepEqual(counts,{fills:0,submits:0});
      t.diagnostic(JSON.stringify({phase,requestId,jobId:(await inspect()).jobId,status:'revoked',runs:0,...counts}));
      return;
    }
    assert.equal(claimed.requestId,requestId);
    const input={requestId,deadlineAt:Date.now()+30000,paramsWire:encodeValue(claimed.scope.args),target:{mode:'owned',url:root},
      source:{kind:'saved',scriptId:installation.scriptId,revision:installation.revision,contentHash:installation.contentHash},
      expectedTaskGeneration:installation.generation,expectedTaskInstallationId:installation.installationId};
    const run=await ledger.withControllerAdmission(input,fence=>authority.startControllerRun(input,sender,fence));
    const {runId,resultId}=run;
    const readRun=async()=>(await rows('runs')).find(row=>row.runId===runId);
    let afterAutoOff;
    const stop=async()=>{
      await ledger.revokeRequest({source,requestId});
      await authority.stopControllerRun({runId,requestId:crypto.randomUUID()},sender);
    };
    const context=createRunContext({identity:run.identity,revision:run.revision,target:run.target,dom:null,
      transport:{async request(envelope){
        const op=envelope.operation;
        if(phase==='stop-first'&&op.method==='locatorAction'&&controlValue(op.args)[1].action==='click'){
          assert.equal(editor.value,args.prompt);
          await ledger.setAutoEnabled(false);
          afterAutoOff=(await readRun()).state;
          assert.equal(afterAutoOff,'running');
          await stop();
        }
        return authority.controllerOperation({envelope},sender);
      }}});
    t.after(()=>context.dispose());
    const execution=runInNewContext(run.sourceUtf8+'\nmain()',{URL,page:context.page,params:decodeValue(run.paramsWire)});
    const outcome=execution.then(()=>null,error=>error.code||error.message);
    if(phase!=='stop-first'){
      await Promise.race([pending.promise,outcome.then(code=>assert.fail('ended before click: '+code))]);
      assert.equal(counts.submits,1);
      if(phase==='revoke-before-ack'){
        await authority.setInstalledTaskEnabled({taskId,version,enabled:false,expectedGeneration:installation.generation,
          expectedInstallationId:installation.installationId},sender);
      }else await stop();
      ack.resolve();
    }
    const error=await outcome;
    const original=await readRun();
    const clicks=(await rows('commandJournal')).filter(row=>row.runId===runId&&row.tag==='controller-operation'&&
      row.envelope.operation.method==='locatorAction'&&controlValue(row.envelope.operation.args)[1].action==='click');
    const submissions=clicks.reduce((sum,row)=>sum+row.submissionCount,0);
    assert.equal(await claim(),null);
    const runs=(await rows('runs')).filter(row=>row.requestId===requestId).length;
    const results=(await rows('results')).filter(row=>row.runId===runId).length;
    t.diagnostic(JSON.stringify({phase,requestId,jobId:claimed.jobId,runId,reservedResultId:resultId,runs,results,
      afterAutoOff,runState:original.state,terminalReason:original.terminalReason,error,
      clicks:clicks.map(row=>({state:row.state,submissionCount:row.submissionCount})),...counts}));
    assert.equal(runs,1);
    assert.equal(results,0);
    assert.equal(original.terminalReason,phase==='revoke-before-ack'?'E_PERMISSION':'E_CANCELLED');
    assert.deepEqual(clicks.map(row=>row.state),phase==='stop-first'?[]:['effect_unknown']);
    assert.equal(original.state,'stopping');
    assert.equal(error,original.terminalReason);
    assert.deepEqual(counts,{fills:1,submits:phase==='stop-first'?0:1});
    assert.equal(submissions,counts.submits);
  });
}
