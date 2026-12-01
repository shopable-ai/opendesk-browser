export const LOCAL_AGENT_PROTOCOL='opendesk.local-agent.command.v1';
export const LOCAL_AGENT_BROWSER_PROTOCOL='opendesk.local-agent.browser.v1';
export const CHATGPT_ORIGIN='https://chatgpt.com';
export const LOCAL_AGENT_RECEIPT_PREFIX='OpenDesk Desktop result (data only)\n';
const UUID='[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}';
const workspace=new RegExp('^workspace-'+UUID+'$');
const route=new RegExp('^/c/('+UUID+')$');
const pendingRoute=new RegExp('^/c/local-chatgpt(?:%3a|:)'+UUID+'$','i');
const uuid=new RegExp('^'+UUID+'$');
export const requestIdIsValid=value=>typeof value==='string'&&uuid.test(value);
const opaqueId=value=>typeof value==='string'&&/^[A-Za-z0-9._:-]{1,128}$/.test(value);
const providerId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(value);
const repairReceiptIsValid=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);
const encoder=new TextEncoder();
const bytes=value=>encoder.encode(value).byteLength;
const bounded=(value,max)=>typeof value==='string'&&Boolean(value.trim())&&!value.includes('\0')&&
  value.isWellFormed()&&bytes(value)<=max;
const base=['protocol','requestId','taskId','action','agent','workspaceId','returnMode'];
const thread=['threadId','expectedTurnId'];
const actions=new Map([
  ['create',{required:['title','prompt']}],
  ['continue',{required:[...thread,'prompt']}],
  ['status',{required:[]}],
  ['interrupt',{required:thread}],
  ['steer',{required:[...thread,'prompt']}],
  ['fork',{required:thread,optional:['title','prompt']}]
]);
export const returnModes=Object.freeze(['none','summary','full']);
export function localAgentConversationId(url){
  if(typeof url!=='string'||!url.startsWith(CHATGPT_ORIGIN+'/'))return null;
  try{
    const parsed=new URL(url);
    return parsed.origin===CHATGPT_ORIGIN?route.exec(parsed.pathname)?.[1]??null:null;
  }catch{return null;}
}

export function localAgentNewChatRoute(url){
  if(typeof url!=='string'||!url.startsWith(CHATGPT_ORIGIN+'/'))return null;
  try{
    const {origin,pathname}=new URL(url);
    if(origin!==CHATGPT_ORIGIN)return null;
    if(pathname==='/')return 'new';
    return pendingRoute.test(pathname)?'pending':null;
  }catch{return null;}
}

export function parseLocalAgentCommand(text){
  if(typeof text!=='string'||text.length>200*1024||bytes(text)>200*1024)return null;
  let data;
  try{data=JSON.parse(text);}catch{return null;}
  if(!data||typeof data!=='object'||Array.isArray(data))return null;
  const rule=actions.get(data.action);
  if(!rule)return null;
  const required=[...base,...rule.required],allowed=[...required,...(rule.optional??[])];
  if(required.some(key=>!Object.hasOwn(data,key))||Object.keys(data).some(key=>!allowed.includes(key)))return null;
  if(data.protocol!==LOCAL_AGENT_PROTOCOL||data.agent!=='codex'||!requestIdIsValid(data.requestId)||
    !requestIdIsValid(data.taskId)||typeof data.workspaceId!=='string'||!workspace.test(data.workspaceId)||
    !returnModes.includes(data.returnMode))return null;
  if(thread.some(key=>Object.hasOwn(data,key)&&!providerId(data[key]))||
    Object.hasOwn(data,'title')&&!bounded(data.title,200)||Object.hasOwn(data,'prompt')&&!bounded(data.prompt,32768))return null;
  // All admitted properties are strings; counting JSON string tokens detects
  // duplicate property names that JSON.parse would otherwise silently merge.
  if((text.match(/"(?:[^"\\]|\\.)*"/gu)?.length??0)!==Object.keys(data).length*2)return null;
  return Object.fromEntries(allowed.filter(key=>Object.hasOwn(data,key)).map(key=>[key,data[key]]));
}

export const localAgentTerminal=status=>['completed','failed','interrupted','outcome_unknown','steered','interrupt_requested'].includes(status);
export function readLocalAgentPacket(packet){
  if(packet?.v!==1||packet.protocol!==LOCAL_AGENT_PROTOCOL||!requestIdIsValid(packet.requestId)||
    !['local-agent.response','local-agent.event'].includes(packet.kind)||bytes(JSON.stringify(packet))>=48*1024)return null;
  if(Object.hasOwn(packet,'error')){
    if((packet.kind==='local-agent.response')===Object.hasOwn(packet,'result')||!opaqueId(packet.error?.code)||
      typeof packet.error.message!=='string')return null;
    // Host error messages may contain local context. Keep only the outcome.
    const unknown=['unknown','outcome_unknown'].includes(String(packet.error.outcome??'').toLowerCase())||
      (!packet.error.outcome&&packet.error.code==='E_LIMIT');
    if(packet.kind==='local-agent.response')return {status:unknown?'outcome_unknown':'failed',rejected:true,errorCode:packet.error.code};
    if(!requestIdIsValid(packet.result?.taskId)||!['failed','unknown','outcome_unknown'].includes(packet.result.status))return null;
    return {taskId:packet.result.taskId,status:unknown||packet.result.status!=='failed'?'outcome_unknown':'failed',rejected:true};
  }
  const result=packet.result;
  const status=result?.status==='starting'?'admitted':result?.status==='unknown'?'outcome_unknown':result?.status;
  const exits=result?.observedCommandExitCodes;
  if(!result||!requestIdIsValid(result.taskId)||
    !(['admitted','running'].includes(status)||localAgentTerminal(status))||
    ['threadId','turnId'].some(key=>Object.hasOwn(result,key)&&!providerId(result[key]))||
    Object.hasOwn(result,'eventSeq')&&(!Number.isSafeInteger(result.eventSeq)||result.eventSeq<0)||
    ['summary','output'].some(key=>Object.hasOwn(result,key)&&typeof result[key]!=='string')||
    Object.hasOwn(result,'observedCommandExitCodes')&&(!Array.isArray(exits)||exits.length>12||
      exits.some(code=>!Number.isInteger(code)||code< -255||code>255))||
    Object.hasOwn(result,'repairReceipt')&&!repairReceiptIsValid(result.repairReceipt))return null;
  return {...Object.fromEntries(['taskId','threadId','turnId','eventSeq','summary','output','repairReceipt','observedCommandExitCodes']
    .filter(key=>Object.hasOwn(result,key)).map(key=>[key,result[key]])),status};
}

export function formatLocalAgentReceipt(row,result){
  const receipt={protocol:'opendesk.local-agent.result.v1',requestId:row.requestId,taskId:row.taskId,
    ...(result.threadId?{threadId:result.threadId}:{}),...(result.turnId?{turnId:result.turnId}:{}),status:result.status,
    ...(result.automaticRepairAvailable?{automaticRepairAvailable:true}:{}),
    ...(row.returnMode!=='none'&&result.observedCommandExitCodes?.length?
      {observedCommandExitCodes:result.observedCommandExitCodes}:{})};
  // Encode markup punctuation so receipt data cannot introduce rendered links
  // or a nested command block. The user-turn prefix also fences discovery.
  const format=()=>LOCAL_AGENT_RECEIPT_PREFIX+JSON.stringify(receipt).replace(/"(?:[^"\\]|\\.)*"/gu,
    token=>token.replace(/[<>&\x60\[\]*_~]/g,character=>'\\u'+character.charCodeAt(0).toString(16).padStart(4,'0')));
  const field=row.returnMode==='full'&&result.output!==undefined?'output':'summary';
  if(result[field]){
    const characters=[...result[field]];
    let low=0,high=characters.length;
    receipt.truncated=true;
    while(low<high){
      const size=Math.ceil((low+high)/2);
      receipt[field]=characters.slice(0,size).join('');
      if(bytes(format())<=8192)low=size;else high=size-1;
    }
    receipt[field]=characters.slice(0,low).join('');
    if(low===characters.length)delete receipt.truncated;
  }
  return format();
}
