// SW-only lifecycle manager for the fixed Offscreen RunHost document.
// Execution, Provider claims, permission gates, and durable Run/Result stay
// owned by the EXISTING Controller and Cloud Authority, never this helper.
import {CLOUD_RUNNER_DOCUMENT_PATH} from '../tool-document-url.js';
import {withRunAdmissionLock} from '../platform/host/run-admission-lock.js';

export function createCloudRunnerLifecycle({api=globalThis.chrome,locks=globalThis.navigator?.locks,
  hasPendingWebTasks=async()=>false}={}){
  if(typeof api?.runtime?.getURL!=='function'||
     typeof api?.runtime?.getContexts!=='function'||
     typeof api?.offscreen?.createDocument!=='function'||
     typeof api?.offscreen?.closeDocument!=='function')
    throw Error('E_CLOUD_RUNNER_NATIVE_API');

  // Serialize STOP/UNPAIR against a concurrent APPROVE, then inspect the
  // latest durable state on each pass. Do not coalesce away a newer request.
  let queue=Promise.resolve();
  async function reconcileNow(broker){
    const cloud=broker?.authority?.cloud;
    if(typeof broker?.storage?.transaction!=='function')
      throw Error('E_CLOUD_RUNNER_CONTRACT');
    const enabled=(await cloud?.read?.())?.enabled===true;
    const appPending=await broker.authority.schedules?.hasPendingAppServices?.()===true;
    const webPending=await hasPendingWebTasks()===true;
    const documentUrl=api.runtime.getURL(CLOUD_RUNNER_DOCUMENT_PATH);
    const contexts=await api.runtime.getContexts({
      contextTypes:['OFFSCREEN_DOCUMENT'],documentUrls:[documentUrl]
    });
    if(!Array.isArray(contexts)||contexts.length>1||
       contexts.some(context=>context.contextType!=='OFFSCREEN_DOCUMENT'||
         context.documentUrl!==documentUrl))
      throw Error('E_CLOUD_RUNNER_CONTEXT');

    if(enabled||appPending||webPending){
      if(contexts.length===1)return {state:'ready'};
      await api.offscreen.createDocument({
        url:CLOUD_RUNNER_DOCUMENT_PATH,reasons:['WORKERS'],
        justification:'Execute approved Tasks and installed app services through the shared RunHost'
      });
      return {state:'created'};
    }
    if(!contexts.length)return {state:'absent'};

    return withRunAdmissionLock(async()=>{
      // Admission must not claim @slot between this idle check and completion
      // of closeDocument: a second slot read alone still leaves an await race.
      // STOP fences the Run before signalling its Host. Closing the document
      // while @slot is occupied would abandon Controller retirement/result
      // settlement and could turn a known effect into OUTCOME_UNKNOWN.
      const slot=await broker.storage.transaction(['runs'],'readonly',
        tx=>tx.get('runs','@slot'));
      if(slot?.currentRunId||slot?.preview)return {state:'retained-pending'};

      // State may have changed while IndexedDB was read; recheck the current
      // approval before a global chrome.offscreen.closeDocument() operation.
      if((await cloud?.read?.())?.enabled===true||await broker.authority.schedules?.hasPendingAppServices?.()===true||
        await hasPendingWebTasks()===true)return {state:'ready'};
      await api.offscreen.closeDocument();
      return {state:'closed'};
    },{locks});
  }
  async function forceCloseNow({broker,expectedDocumentId}={}){
    if(typeof broker?.storage?.transaction!=='function')throw Error('E_CLOUD_RUNNER_CONTRACT');
    if(typeof expectedDocumentId!=='string'||!expectedDocumentId)return {state:'invalid-document-id',closed:false};
    return withRunAdmissionLock(async()=>{
      const documentUrl=api.runtime.getURL(CLOUD_RUNNER_DOCUMENT_PATH);
      const contexts=await api.runtime.getContexts({});
      if(!Array.isArray(contexts))throw Error('E_CLOUD_RUNNER_CONTEXT');
      const match=contexts.find(context=>context?.documentId===expectedDocumentId);
      if(!match)return {state:'absent',closed:false};
      // Never close SIDE_PANEL, TAB, or non-cloud-runner hosts via offscreen.closeDocument().
      if(match.contextType!=='OFFSCREEN_DOCUMENT'||match.documentUrl!==documentUrl)
        return {state:'non-offscreen',closed:false,contextType:match.contextType??null};
      await api.offscreen.closeDocument();
      return {state:'closed',closed:true};
    },{locks});
  }
  function forceCloseStalledDocument(options){
    const operation=queue.catch(()=>{}).then(()=>forceCloseNow(options));
    queue=operation;
    return operation;
  }
  function reconcile(broker){
    const operation=queue.catch(()=>{}).then(()=>reconcileNow(broker));
    queue=operation;
    return operation;
  }
  return Object.freeze({reconcile,forceCloseStalledDocument});
}
