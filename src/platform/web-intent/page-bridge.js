import {EXTENSION_ID_PATTERN} from './page-discovery.js';

const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const BRIDGE_KEYS='message,protocol,requestId,targetExtensionId';
const DEFAULT_MAX_BYTES=16384;
const DEFAULT_MAX_REPLAY_IDS=512;

// Generic ISOLATED CustomEvent bridge scoped by targetExtensionId, one-time
// UUID requestId replay protection, strict JSON envelope shape, and pagehide fence.
export function installWebIntentBridge({
  protocol,
  enabled=true,
  isEligible,
  requestEvent,
  ackEvent,
  responseEvent,
  relayProtocol,
  validatePayload,
  mapError,
  maxBytes=DEFAULT_MAX_BYTES,
  maxReplayIds=DEFAULT_MAX_REPLAY_IDS,
  page=globalThis.window,
  runtime=globalThis.chrome?.runtime
}={}){
  const id=runtime?.id;
  if(!enabled||!page||page.top!==page||!EXTENSION_ID_PATTERN.test(id)||
     typeof protocol!=='string'||!protocol||
     typeof requestEvent!=='string'||!requestEvent||
     typeof ackEvent!=='string'||!ackEvent||
     typeof responseEvent!=='string'||!responseEvent||
     typeof relayProtocol!=='string'||!relayProtocol||
     typeof isEligible!=='function'||typeof validatePayload!=='function')
    return ()=>{};
  const key=Symbol.for('opendesk.web-intent.bridge.'+protocol+'.'+id);
  if(page[key])return ()=>{};
  page[key]=true;
  let suspended=false;
  const seenRequests=new Set();
  const encoder=new TextEncoder();
  const eligible=()=>!suspended&&page.top===page&&isEligible(page);
  const dispatchBridge=(type,detail)=>{
    const EventCtor=page.CustomEvent||globalThis.CustomEvent;
    page.dispatchEvent(new EventCtor(type,{detail:JSON.stringify(detail)}));
  };
  const rememberRequest=requestId=>{
    if(seenRequests.has(requestId))return false;
    if(seenRequests.size>=maxReplayIds)seenRequests.delete(seenRequests.values().next().value);
    seenRequests.add(requestId);
    return true;
  };
  const sendRuntimeMessage=envelope=>new Promise((resolve,reject)=>{
    let settled=false;
    const done=(fn,value)=>{
      if(settled)return;
      settled=true;
      fn(value);
    };
    try{
      const result=runtime.sendMessage(envelope,reply=>{
        const message=runtime.lastError?.message;
        if(message)done(reject,{message});
        else done(resolve,reply);
      });
      if(result&&typeof result.then==='function'){
        result.then(reply=>done(resolve,reply),err=>done(reject,err));
      }
    }catch(err){done(reject,err);}
  });
  const onBridgeRequest=event=>{
    const raw=event?.detail;
    if(typeof raw!=='string'||!raw.length||raw.length>maxBytes||encoder.encode(raw).length>maxBytes)return;
    let parsed;
    try{parsed=JSON.parse(raw);}catch{return;}
    if(!parsed||typeof parsed!=='object'||Array.isArray(parsed)||
      Object.keys(parsed).sort().join(',')!==BRIDGE_KEYS||
      parsed.protocol!==requestEvent)return;
    if(parsed.targetExtensionId!==id)return;
    if(!eligible()||typeof parsed.requestId!=='string'||!UUID.test(parsed.requestId))return;
    const payload=parsed.message;
    if(!validatePayload(payload))return;
    if(!rememberRequest(parsed.requestId))return;
    dispatchBridge(ackEvent,{protocol:ackEvent,targetExtensionId:id,requestId:parsed.requestId});
    void sendRuntimeMessage({
      protocol:relayProtocol,
      targetExtensionId:id,
      requestId:parsed.requestId,
      payload
    }).then(reply=>{
      if(!eligible())return;
      const response=reply&&typeof reply==='object'
        ?reply
        :(typeof mapError==='function'
          ?mapError({code:'E_INVALID_RESPONSE'})
          :{ok:false,protocol,error:{code:'E_CONNECT',message:'扩展未返回有效响应，请重试。'}});
      dispatchBridge(responseEvent,{
        protocol:responseEvent,
        targetExtensionId:id,
        requestId:parsed.requestId,
        response
      });
    },error=>{
      if(!eligible())return;
      const response=typeof mapError==='function'
        ?mapError({error})
        :{ok:false,protocol,error:{code:'E_CONNECT',message:'暂时无法连接扩展，请重试。'}};
      dispatchBridge(responseEvent,{
        protocol:responseEvent,
        targetExtensionId:id,
        requestId:parsed.requestId,
        response
      });
    });
  };
  const onPageHide=()=>{suspended=true;};
  const onPageShow=()=>{suspended=false;};
  page.addEventListener(requestEvent,onBridgeRequest);
  page.addEventListener('pagehide',onPageHide);
  page.addEventListener('pageshow',onPageShow);
  return ()=>{
    page.removeEventListener?.(requestEvent,onBridgeRequest);
    page.removeEventListener?.('pagehide',onPageHide);
    page.removeEventListener?.('pageshow',onPageShow);
    delete page[key];
  };
}
