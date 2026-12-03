import {createChatGPTBackgroundAdapter} from '../../../../src/native-agent/chatgpt-background-adapter.js';

// The UI fixture uses the production parser and matcher. Installation lookup,
// scoped log reads and the Chrome boundary are controlled test doubles.
export function addDiagnosticFixture(controller, {manifest,manifestHash}) {
 const edition = new URLSearchParams(location.search).get('edition');
 if (edition==='standard') return;
 const installation = {version:manifest.version,manifestHash,contentHash:manifest.program.sourceHash,
  scriptId:'task:'+manifest.taskId+':'+manifest.version,revision:manifest.program.revision,
  installationId:'fixture-installation',generation:1};
 const counters = {reads:0,previews:0,requests:0,runs:0,results:0,tabs:0,grants:0,sends:0};
 let installed = true, lookupUnavailable = false, ambiguous = false, filteredOut = false;
 const deny = type => () => {counters[type]++;throw Error('UI fixture forbids effects');};
 const adapter = createChatGPTBackgroundAdapter({
  api:{tabs:{create:deny('tabs'),sendMessage:deny('sends')}},ensureRunner:deny('runs'),
  ledger:{admitWebTask:deny('requests'),approveAuto:deny('grants')},
  verifyTaskScope:async scope=>{
   if (lookupUnavailable) throw Error('Fixture lookup unavailable');
   if (ambiguous) throw Object.assign(Error('Fixture has an ambiguous binding'),{code:'E_WEBFLOW_TARGET_AMBIGUOUS'});
   if (!installed || scope.taskId!==manifest.taskId) throw Object.assign(Error('Fixture task is not installed'),{code:'E_TASK_NOT_INSTALLED'});
   return {...manifest,installation};
  },
 });
 const documentAlias = 'fixture-document-A', requestId = 'fixture-request-001', roundAlias = 'fixture-round-A';
 const checked = Date.now();
 const facts = [
  ['receive','received','ingress'], ['parse','confirmed','ingress'], ['admission','accepted','ledger'],
  ['match','confirmed','ingress'], ['approval','approved','host'], ['dispatch','confirmed','controller'],
  ['run','completed','controller'], ['result','persisted','result'],
 ];
 Object.assign(controller,{
  diagnosticsAvailable:true,
  async readDiagnostics(){
   counters.reads++;
   return {ok:true,data:{fence:'fixture-diagnostic-fence',checkedAt:Date.now(),
    probe:{state:'ready',checkedAt:Date.now(),documentAlias,sourceAlias:'fixture-source-A',
     coverage:'continuous',coverageThrough:Date.now()},
    events:facts.filter(([stage])=>!filteredOut||stage!=='result').map(([stage,status,evidence],index)=>({time:checked+index,sequence:index+1,stage,status,evidence,
     requestId,roundAlias,payload:'FIXTURE_PRIVATE_BODY',
     ...(stage==='match'?{taskId:manifest.taskId,taskVersion:manifest.version}:{})})),
    requests:[{requestId,state:'consumed',historical:false,roundAlias,taskId:manifest.taskId,taskVersion:manifest.version,
     runId:'fixture-run-001',resultId:'fixture-result-001',runState:'confirmed',resultState:'confirmed',
     runCheckedAt:checked,resultCheckedAt:checked,executionState:'completed',deliveryState:'unknown',
     credentials:'FIXTURE_PRIVATE_CREDENTIAL'}],
   }};
  },
  verifyDiagnostics:fence=>({ok:fence==='fixture-diagnostic-fence',data:{validUntil:Date.now()+10_000}}),
  subscribeDiagnostics:()=>()=>{},
 });
 window.webflowDiagnosticFixture = Object.freeze({
  async simulate(input){
   counters.previews++;
   return adapter.simulate(input);
  },
  counts:()=>({...counters}),setInstalled:value=>{installed=value;},setLookupUnavailable:value=>{lookupUnavailable=value;},
  setAmbiguous:value=>{ambiguous=value;},setFilteredOut:value=>{filteredOut=value;},
 });
}
