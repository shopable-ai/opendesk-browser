(function(){
'use strict';

/* R0.4A: source identity, eligibility, deterministic ranking and bounded playback.
   No third-party player control, network discovery or remote URL forwarding. */
const SOURCE_TYPES=new Set(['OFFICIAL_LINK','AUTHORIZED_MEDIA','CATALOG_ONLY','UNAVAILABLE']);
class SourceRegistry{
 constructor(){this.byId=new Map();}
 add(input){
  if(!input||!(/^[a-z0-9][a-z0-9:._-]{2,79}$/.test(input.sourceId||''))||!SOURCE_TYPES.has(input.type))
   throw Error('Invalid source identity or type');
  if(this.byId.has(input.sourceId))throw Error('Duplicate sourceId: '+input.sourceId);
  const pick=(value,allowed)=>allowed.includes(value)?value:'UNKNOWN';
  const row=Object.freeze({
   sourceId:input.sourceId,type:input.type,label:String(input.label||'未知来源').slice(0,70),
   platform:String(input.platform||'UNKNOWN').slice(0,40),
   contentKey:typeof input.contentKey==='string'?input.contentKey:'UNKNOWN',
   authorization:pick(input.authorization,['APPROVED','DENIED','UNKNOWN']),
   rights:pick(input.rights,['SELF_AUTHORED','CONTRACTED','NONE','UNKNOWN']),
   region:pick(input.region,['SUPPORTED','UNSUPPORTED','UNKNOWN']),
   entitlement:pick(input.entitlement,['VERIFIED','SELF_REPORTED','NOT_REQUIRED','NONE','UNKNOWN']),
   availability:pick(input.availability,['AVAILABLE','UNAVAILABLE','UNKNOWN']),
   verificationLevel:pick(input.verificationLevel,['OWNED_VIDEO_EVENTS','OFFICIAL_URL','CATALOG','UNKNOWN']),
   lastOutcome:pick(input.lastOutcome,['VERIFIED','FAILED','UNKNOWN']),
   checkedAt:typeof input.checkedAt==='number'&&Number.isFinite(input.checkedAt)?input.checkedAt:'UNKNOWN',
   cost:typeof input.cost==='number'&&Number.isFinite(input.cost)&&input.cost>=0?input.cost:'UNKNOWN',
   mediaUrl:typeof input.mediaUrl==='string'?input.mediaUrl:null,
   pageUrl:typeof input.pageUrl==='string'?input.pageUrl:null
  });
  this.byId.set(row.sourceId,row);return row;
 }
 list(){return [...this.byId.values()];}
}
const sourceContentKey=ctx=>{
 if(!ctx?.siteId||!ctx?.title||ctx.recognitionState!=='recognized')return 'UNKNOWN';
 const ep=ctx.episode==='unknown'?'single-or-unknown':
  String(ctx.episode.season??0)+'-'+String(ctx.episode.number);
 return [ctx.siteId,String(ctx.title).trim(),ep].join('|');
};
function rankSources(items,{contentKey='UNKNOWN',preferredSourceId=null}={}){
 const rows=items.map(source=>{
  const exact=contentKey!=='UNKNOWN'&&source.contentKey===contentKey;
  const openable=source.type==='OFFICIAL_LINK'&&Boolean(source.pageUrl)&&source.availability!=='UNAVAILABLE';
  const playable=source.type==='AUTHORIZED_MEDIA'&&exact&&
   source.authorization==='APPROVED'&&source.rights==='SELF_AUTHORED'&&
   source.region==='SUPPORTED'&&source.entitlement==='NOT_REQUIRED'&&
   source.availability!=='UNAVAILABLE'&&source.verificationLevel==='OWNED_VIDEO_EVENTS'&&Boolean(source.mediaUrl);
  const reason=playable?'自制授权媒体 · 作品匹配 · 无需额外付费':
   openable?'官方页面入口可打开 · 权益与实际播放未核验':
   source.authorization==='DENIED'?'来源未授权，禁止播放':
   source.region==='UNSUPPORTED'?'当前地区不适用':
   source.entitlement==='NONE'?'未核验观看权益':
   source.type==='CATALOG_ONLY'?'仅渠道信息 · 不可观测播放':
   source.availability==='UNAVAILABLE'?'来源已知不可用':
   source.type==='AUTHORIZED_MEDIA'?'匹配、权益或授权证据不足':'暂不可用';
  const tier=playable?0:openable?1:2;
  const score=[
   tier,exact?0:1,source.region==='SUPPORTED'?0:source.region==='UNKNOWN'?1:2,
   source.entitlement==='VERIFIED'||source.entitlement==='NOT_REQUIRED'?0:source.entitlement==='SELF_REPORTED'?1:2,
   source.cost==='UNKNOWN'?1:0,source.cost==='UNKNOWN'?0:source.cost,
   source.lastOutcome==='VERIFIED'?0:source.lastOutcome==='UNKNOWN'?1:2,
   preferredSourceId===source.sourceId?0:1
  ];
  return {source,exact,playable,openable,reason,score};
 });
 return rows.sort((a,b)=>{
  for(let i=0;i<a.score.length;i++)if(a.score[i]!==b.score[i])return a.score[i]-b.score[i];
  return a.source.sourceId.localeCompare(b.source.sourceId);
 });
}
function createSourceOrchestrator({playOwned,stopOwned,inspectOwned,onUpdate=()=>{},maxFallbacks=1,timeoutMs=5500}){
 let version=0,active=null,snapshot={status:'IDLE',operationId:null,sourceId:null,attempts:[]};
 const publish=(next,ticket)=>{
  if(ticket!==version)return;
  snapshot={...snapshot,...next};onUpdate({...snapshot});
 };
 function cancel(reason='STOPPED'){
  ++version;active?.abort();active=null;stopOwned();
  snapshot={status:reason,operationId:null,sourceId:null,attempts:[]};
  onUpdate({...snapshot});
 }
 function start(rows,{sourceId=null,allowFallback=true}={}){
  cancel('REPLACED');
  const token=version,controller=new AbortController();
  active=controller;
  const allowed=rows.filter(row=>row.playable);
  const preferred=sourceId?allowed.find(row=>row.source.sourceId===sourceId):allowed[0];
  const queue=preferred?[preferred,...(allowFallback?allowed.filter(row=>row!==preferred):[])]:[];
  const operationId='svip-'+Date.now().toString(36)+'-'+token.toString(36);
  publish({status:'PREPARING',sourceId:preferred?.source.sourceId||null,operationId,attempts:[]},token);
  if(!preferred){
   publish({status:'ALL_UNAVAILABLE'},token);
   active=null;return Promise.resolve({...snapshot});
  }
  // Called synchronously from a user click: first owned video.play() retains user activation.
  const perform=async()=>{
   const attempts=[];
   for(let i=0;i<Math.min(queue.length,1+maxFallbacks);i++){
    if(controller.signal.aborted||token!==version)return {...snapshot};
    const row=queue[i];publish({status:i?'FALLBACK':'PREPARING',sourceId:row.source.sourceId,attempts:[...attempts]},token);
    let result;
    try{result=await playOwned(row.source,controller.signal,timeoutMs);}
    catch{result={outcome:'UNKNOWN',reason:'UNEXPECTED_PLAYER_ERROR'};}
    if(controller.signal.aborted||token!==version)return {...snapshot};
    const outcome=['VERIFIED','FAILED','UNKNOWN','GESTURE_REQUIRED'].includes(result?.outcome)?result.outcome:'UNKNOWN';
    attempts.push({sourceId:row.source.sourceId,outcome,reason:String(result?.reason||'UNKNOWN').slice(0,80)});
    if(outcome==='VERIFIED'){
     publish({status:'PLAYING_VERIFIED',sourceId:row.source.sourceId,attempts:[...attempts]},token);
     active=null;return {...snapshot};
    }
    // Unknown and browser gesture denial do NOT trigger automatic retries.
    if(outcome!=='FAILED'){
     stopOwned();
     publish({status:outcome==='GESTURE_REQUIRED'?'NEEDS_USER_ACTION':'UNKNOWN',attempts:[...attempts]},token);
     active=null;return {...snapshot};
    }
    stopOwned();
   }
   publish({status:'ALL_FAILED',attempts:[...attempts]},token);active=null;return {...snapshot};
  };
  return perform();
 }
 function readback(){
  const observation=inspectOwned();
  return {...snapshot,observation:observation&&typeof observation==='object'?{...observation}:null};
 }
 return {start,cancel,readback};
}
function makeOwnedPlayer(video,allowedUrls){
 function stop(){
  if(!video)return;
  video.pause();video.removeAttribute('src');video.load();delete video.dataset.vpSourceId;
 }
 function inspect(){
  if(!video)return null;
  return {sourceId:video.dataset.vpSourceId||null,paused:video.paused,ended:video.ended,
   readyState:video.readyState,currentTime:Number(video.currentTime)||0,
   videoWidth:video.videoWidth||0,errorCode:video.error?.code??null};
 }
 function play(source,signal,timeoutMs){
  if(!video||!allowedUrls.has(source.mediaUrl))
   return Promise.resolve({outcome:'UNKNOWN',reason:'MEDIA_NOT_ADMITTED'});
  stop();video.dataset.vpSourceId=source.sourceId;video.src=source.mediaUrl;
  // The play() call is issued during the originating user gesture.
  return new Promise(resolve=>{
   let done=false,timer=null;
   const beginning=Number(video.currentTime)||0;
   const finish=(outcome,reason)=>{
    if(done)return;done=true;clearTimeout(timer);
    for(const [event,handler] of listeners)video.removeEventListener(event,handler);
    signal.removeEventListener('abort',aborted);
    resolve({outcome,reason});
   };
   const aborted=()=>finish('CANCELLED','ABORTED');
   const progress=()=>{
    let frames=null;
    try{frames=video.getVideoPlaybackQuality?.().totalVideoFrames??null;}catch{}
    if(video.readyState>=2&&!video.paused&&video.videoWidth>0&&
       video.currentTime-beginning>=0.08&&(frames===null||frames>0))
      finish('VERIFIED','VIDEO_FRAME_AND_TIME_ADVANCED');
   };
   const failed=()=>finish('FAILED','MEDIA_ERROR_'+(video.error?.code??'UNKNOWN'));
   const listeners=[['timeupdate',progress],['playing',progress],['loadeddata',progress],['error',failed]];
   for(const [event,handler] of listeners)video.addEventListener(event,handler);
   signal.addEventListener('abort',aborted,{once:true});
   timer=setTimeout(()=>finish('UNKNOWN','PLAYBACK_NOT_OBSERVED_BEFORE_DEADLINE'),timeoutMs);
   if(signal.aborted){aborted();return;}
   try{
    const promise=video.play();
    Promise.resolve(promise).then(progress,error=>{
     if(signal.aborted){aborted();return;}
     if(error?.name==='NotAllowedError')finish('GESTURE_REQUIRED','USER_GESTURE_REQUIRED');
     else if(video.error)failed();
     else if(error?.name==='NotSupportedError')finish('FAILED','MEDIA_ERROR_4');
     else finish('UNKNOWN','PLAY_REJECTED');
    });
   }catch(error){finish(error?.name==='NotAllowedError'?'GESTURE_REQUIRED':'UNKNOWN','PLAY_THROWN');}
  });
 }
 return {play,stop,inspect};
}

const bridge=globalThis.OpenDeskTool;
if(!bridge?.root||typeof bridge.request!=='function')return;
const {root,request}=bridge,el=id=>root.querySelector('#'+id);
const PROVIDERS=Object.freeze([
 {id:'tencent',name:'腾讯视频'},{id:'iqiyi',name:'爱奇艺'},
 {id:'youku',name:'优酷'},{id:'mango',name:'芒果 TV'},
 {id:'bilibili',name:'哔哩哔哩'}
]);
const SHARE_KEYS=new Set(['vid','v','id','ep','episode','episode_number','p','bvid','aid','cid','season_id','episode_id']);
const OPEN_RECEIPT_UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
let page=null,memberRecords=[],etag=null,storageReady=false,writing=false;
let memberDirty=false,memberDraftRevision=0;
let selectedMemberProvider=PROVIDERS[0].id,followMemberPage=true;
let closed=false,stopped=false,pageEpoch=0,copyEpoch=0,eventTimer=null;
let stopState=null;
let officialOperation=null,verifiedUnknown=null;
let officialOutcomeChange=0;
const uncertainOfficial=new Map(),observedOfficial=new Map();
function reportMemberState(){bridge.setState?.({dirty:memberDirty,busy:writing});}
function flash(text='',kind=''){
 const node=el('vp-flash');node.textContent=text;node.dataset.kind=kind;node.hidden=!text;
}
function safeUrl(input){
 if(typeof input!=='string'||input.length>4096)return null;
 try{const u=new URL(input);return (u.protocol==='https:'||u.protocol==='http:')&&!u.username&&!u.password?u:null;}
 catch{return null;}
}
function shareUrl(u){
 if(!u)return '';
 const safe=new URL(u.href);safe.hash='';
 for(const key of [...safe.searchParams.keys()])if(!SHARE_KEYS.has(key.toLowerCase()))safe.searchParams.delete(key);
 return safe.href;
}
function paintLinkFeedback(text=''){
 const feedback=el('vp-copy-feedback');feedback.textContent=text;feedback.hidden=!text;
}
function officialRetryVerified(){
 return verifiedUnknown!==null&&verifiedUnknown.destination===page?.url?.href&&
  verifiedUnknown.revision===page?.context?.contentRevision&&
  verifiedUnknown.marker===uncertainOfficial.get(verifiedUnknown.destination);
}
function validOpenReceipt(value){
 return typeof value==='string'&&value.length===36&&OPEN_RECEIPT_UUID.test(value);
}
function officialFeedback(){
 if(!officialOperation)return '';
 const {epoch,feedback,observed,outcomeUnknown,episodeName,stopFeedbackPrefix}=officialOperation;
 const message=outcomeUnknown?'本次打开结果未知。请核对 Chrome 标签页。':feedback;
 if(stopped&&stopFeedbackPrefix!==null){
  return message?stopFeedbackPrefix+message:'';
 }
 if(epoch===pageEpoch)return feedback;
 return observed||outcomeUnknown?'上一次开页（'+episodeName+'）：'+message:'';
}
function paintOfficialState(){
 const destination=page?.url?.href,uncertain=uncertainOfficial.has(destination)&&!officialRetryVerified();
 const opening=officialOperation?.feedback===null;
 const open=el('vp-open');
 open.setAttribute('aria-disabled',String(!destination||!page?.context?.contentRevision||page?.watchProblem||
   opening||uncertain));
 el('vp-route-state').textContent=uncertain?'待核对':page?.watchProblem?'等待重新识别':destination?'可打开原站':'不可用';
 el('vp-open-unknown').hidden=!uncertain;
 el('vp-open-recover').hidden=!uncertain||opening;
}

const previewMode=bridge.demoMode==='R04A_AUTHORIZED_MEDIA'&&
 /\/projects\/video-svip\/preview\/index\.html$/.test(globalThis.location?.pathname||'');
const playerNode=el('vp-owned-video');
const mediaUrls=previewMode?Object.freeze({
 good:new URL('../../video-downloader/tests/fixtures/tiny.mp4',globalThis.location.href).href,
 bad:new URL('./__r04a_missing_media__.mp4',globalThis.location.href).href
}):Object.freeze({});
const admittedMedia=new Set(previewMode?[mediaUrls.good,mediaUrls.bad]:[]);
const owned=makeOwnedPlayer(playerNode,admittedMedia);
let sourceRows=[],lastContentKey='UNKNOWN',sessionPreferred=null;
const measuredHealth=new Map(); // only actual owned-media observations, never fabricated external SLA
const orchestrator=createSourceOrchestrator({
 playOwned:owned.play,stopOwned:owned.stop,inspectOwned:owned.inspect,
 onUpdate:()=>paintSources()
});
function discoverSources(){
 const ctx=page?.context,registry=new SourceRegistry();
 if(!ctx?.siteId||!page?.url)return [];
 const contentKey=sourceContentKey(ctx),official=page.url;
 registry.add({sourceId:'official:'+ctx.siteId,type:'OFFICIAL_LINK',
  label:(ctx.siteName||'当前平台')+' · 原站入口',platform:ctx.siteId,
  contentKey,authorization:'UNKNOWN',rights:'UNKNOWN',region:'UNKNOWN',
  entitlement:memberRecords.some(r=>r.id===ctx.siteId&&r.expiry>=localDate())?
   'SELF_REPORTED':'UNKNOWN', // manual record, never provider-verified rights
  availability:'UNKNOWN',verificationLevel:'OFFICIAL_URL',pageUrl:official.href});
 // Media sources exist only in a separately labelled preview; no remote
 // VIP parser or arbitrary media URL is admitted into production.
 if(previewMode&&ctx.siteId==='fixture'&&contentKey!=='UNKNOWN'){
  const scene=String(bridge.demoScene||'');
  const media=(id,label,url,props={})=>registry.add({
   sourceId:'demo:'+id,type:'AUTHORIZED_MEDIA',label,platform:'self-authored',
   contentKey,authorization:'APPROVED',rights:'SELF_AUTHORED',
   region:'SUPPORTED',entitlement:'NOT_REQUIRED',cost:0,
   availability:'UNKNOWN',verificationLevel:'OWNED_VIDEO_EVENTS',mediaUrl:url,
   lastOutcome:measuredHealth.get('demo:'+id)?.outcome||'UNKNOWN',
   checkedAt:measuredHealth.get('demo:'+id)?.checkedAt||'UNKNOWN',...props
  });
  if(scene==='r04a-fallback'){media('a-fails','测试来源 A · 确定失败',mediaUrls.bad);
   media('b-backup','测试来源 B · 自制视频',mediaUrls.good);}
  else if(scene==='r04a-unavailable'){media('a-fails','测试来源 A · 失效',mediaUrls.bad);
   media('b-fails','测试来源 B · 失效',mediaUrls.bad);}
  else if(scene==='r04a-unauthorized')media('denied','测试来源 · 未获授权',mediaUrls.good,{authorization:'DENIED'});
  else if(scene==='r04a-region')media('wrong-region','测试来源 · 地区不符',mediaUrls.good,{region:'UNSUPPORTED'});
  else if(scene==='r04a-entitlement')media('no-right','测试来源 · 无权益',mediaUrls.good,{entitlement:'NONE'});
  else if(scene==='r04a-unknown')registry.add({
   sourceId:'demo:iframe',type:'CATALOG_ONLY',label:'跨域 iframe · 不可观测',
   platform:'external-iframe',contentKey,authorization:'UNKNOWN',region:'UNKNOWN',
   entitlement:'UNKNOWN',availability:'UNKNOWN',verificationLevel:'CATALOG'
  });
  else if(scene==='r04a-manual'){media('manual-a','自制测试片 A',mediaUrls.good);
   media('manual-b','自制测试片 B',mediaUrls.good);}
  else media('primary','自制授权测试视频',mediaUrls.good);
 }
 return rankSources(registry.list(),{contentKey,preferredSourceId:sessionPreferred});
}
function paintSources(){
 const panel=el('vp-source-list');if(!panel)return;
 const ctx=page?.context,valid=Boolean(ctx?.siteId&&!stopped);
 const rows=valid?sourceRows:[];
 const chosen=rows[0],state=orchestrator.readback();
 const recovery=['NEEDS_USER_ACTION','UNKNOWN'].includes(state.status)&&
  rows.find(row=>row.playable&&row.source.sourceId===state.sourceId);
 el('vp-source-reason').textContent=chosen?.reason||'当前没有确认可用的候选来源';
 el('vp-source-name').textContent=chosen?.source.label||'暂无推荐来源';
 const action=el('vp-source-play');
 if(action){
  action.hidden=!recovery&&!chosen?.playable;action.disabled=!valid;
  action.textContent=recovery?'重新播放 '+recovery.source.label:
   state.status==='ALL_FAILED'?'重试授权测试媒体':'播放授权测试媒体';
 }
 const description={
  IDLE:'等待用户操作',REPLACED:'已取消旧操作',PREPARING:'正在使用真实视频元素验证…',
  FALLBACK:'首个来源加载失败，正在尝试备用样片…',
  PLAYING_VERIFIED:'已验证样片视频帧，播放时间已前进',
  ALL_FAILED:'已尝试的授权来源均明确失败',ALL_UNAVAILABLE:'没有具备播放准入的来源',
  UNKNOWN:'结果不可确认，点击重新播放即可重试当前样片',NEEDS_USER_ACTION:'浏览器要求新的播放操作，请点击重新播放',
  STOPPED:'已停止测试播放',DOCUMENT_CHANGE:'作品变化，已取消旧播放',
  CLOSED:'侧边栏关闭，已清理自有播放器'
 };
 const status=el('vp-source-status');
 const failures=state.attempts.filter(attempt=>attempt.outcome==='FAILED').map(attempt=>{
  const label=rows.find(row=>row.source.sourceId===attempt.sourceId)?.source.label;
  const reason={MEDIA_ERROR_1:'加载已中止',MEDIA_ERROR_2:'视频加载中断',
   MEDIA_ERROR_3:'视频解码失败',MEDIA_ERROR_4:'媒体文件无法加载或格式不受支持'}[attempt.reason]||'播放失败';
  return (label?label+'：':'')+reason;
 });
 if(status){
  const summary=state.status==='IDLE'&&rows.some(r=>r.source.type==='CATALOG_ONLY')?
   '无法观测跨站媒体的播放结果':
   state.status==='IDLE'&&chosen?.openable?'可打开原站 · 权益未知 · 播放未核验':
   description[state.status]||'等待用户操作';
  status.textContent=[summary,...failures].join('。');
  status.dataset.kind=state.status==='ALL_FAILED'?'error':
   state.status==='NEEDS_USER_ACTION'||state.status==='UNKNOWN'?'warn':'neutral';
 }
 const proof=el('vp-source-evidence');
 if(proof){
  const observe=state.observation;
  proof.textContent=state.operationId?('任务 '+state.operationId+' · 尝试 '+state.attempts.length+
   ' 次 · 独立读回：'+(observe?.sourceId||'无受控视频')+' / readyState '+(observe?.readyState??'UNKNOWN')+
   ' / t='+Number(observe?.currentTime||0).toFixed(2)+'s / '+(observe?.paused?'paused':'active')):
   '未启动授权播放。原站链接仅表示可以打开，不代表实际播放成功。';
 }
 panel.replaceChildren();
 if(rows.length<=1)panel.textContent='暂无其他来源。';
 for(const row of rows.slice(1)){
  const wrap=document.createElement('div');wrap.className='vp-source-row';
  const info=document.createElement('div');info.className='vp-source-info';
  const label=document.createElement('strong');label.textContent=row.source.label;
  const why=document.createElement('small');why.textContent=row.reason;
  info.append(label,why);wrap.append(info);
  if(row.playable){
   const button=document.createElement('button');button.type='button';
   button.className='vp-secondary';button.textContent='播放';
   button.disabled=!valid;button.setAttribute('aria-label','播放 '+row.source.label);
   button.addEventListener('click',()=>startOwned(row.source.sourceId));
   wrap.append(button);
  }else if(row.openable){
   const button=document.createElement('button');button.type='button';
   button.className='vp-secondary';button.textContent='打开原站';
   button.addEventListener('click',()=>void openOfficial());
   wrap.append(button);
  }
  panel.append(wrap);
 }
 const video=el('vp-owned-video');if(video)video.hidden=!previewMode||ctx?.siteId!=='fixture';
 const note=el('vp-source-dev-note');if(note)note.hidden=!previewMode||ctx?.siteId!=='fixture';
}
function refreshSources(){
 const nextKey=sourceContentKey(page?.context);
 if(lastContentKey!==nextKey)sessionPreferred=null;
 lastContentKey=nextKey;
 sourceRows=discoverSources();
 paintSources();
}
function startOwned(sourceId,{allowFallback=true}={}){
 if(closed||stopped||!page?.context||!previewMode)return;
 // Only the pre-admitted local self-authored test video can be played.
 const row=sourceRows.find(x=>x.source.sourceId===sourceId&&x.playable);
 if(!row)return;
 sessionPreferred=sourceId;sourceRows=discoverSources();
 const ticket=pageEpoch;
 const playback=orchestrator.start(sourceRows,{sourceId,allowFallback});
 const operationId=orchestrator.readback().operationId;
 void playback.then(result=>{
  if(ticket!==pageEpoch||closed||stopped||result.operationId!==operationId||
    orchestrator.readback().operationId!==operationId)return;
  for(const attempt of result.attempts||[])if(['VERIFIED','FAILED'].includes(attempt.outcome))
   measuredHealth.set(attempt.sourceId,{outcome:attempt.outcome,checkedAt:Date.now()});
  sourceRows=discoverSources();paintSources(); // independent owned-video readback
 });
}

const statusText=ctx=>{
 if(!ctx)return '正在读取活动文档';
 if(ctx.recognitionState==='recognized')
   return ctx.episode==='unknown'?'已识别影片 · 当前集数未知':'已识别 · 与活动文档核对';
 if(ctx.recognitionState==='needs-confirmation')return '片名尚未确认 · 请等页面加载后重新识别';
 if(ctx.recognitionState==='changing')return '页面内容正在切换 · 尚未确认';
 if(ctx.recognitionState==='unsupported')return '请打开支持的视频播放页，再重新识别';
 return '无法识别影片 · 请检查页面后重试';
};
function paintPage(){
 const ctx=page?.context,siteId=ctx?.siteId;
 const site=siteId?{id:siteId,name:ctx.siteName}:null;
 const url=page?.url;
 const recognized=ctx?.recognitionState==='recognized'&&Boolean(ctx.title);
 el('vp-title').textContent=stopState==='pending'?'正在停止识别':stopState==='unconfirmed'?'停止待核对':
  stopped?'已停止识别':recognized?ctx.title:'未识别影片';
 el('vp-provider').textContent=site?.name||'未识别';
 el('vp-episode').textContent=recognized&&ctx.episode!=='unknown'?
  String(ctx.episode.label||'集数未知').slice(0,50):'集数未知';
 el('vp-page-state').textContent=stopState==='pending'?'正在停止识别并等待在途的原站操作':
  stopState==='unconfirmed'?'停止未确认，请重试停止并核对 Chrome 标签页':stopped?'自动识别已停止':
  page?.pending?'等待当前网页加载':page?.error||
  [statusText(ctx),recognized&&page?.watchProblem?'自动监听不可用，切集后请手动重新识别':''].filter(Boolean).join(' · ');
 el('vp-page-state').dataset.kind=page?.error||stopState==='unconfirmed'?'error':
  ctx?.recognitionState==='recognized'?'ready':
  ctx?.recognitionState==='needs-confirmation'||ctx?.recognitionState==='changing'?'warn':'neutral';
 const open=el('vp-open');open.hidden=!site||!url;open.title=site&&url?url.href:'';
 paintOfficialState();
 const copy=el('vp-copy');copy.hidden=copy.disabled=!site||!url||stopped;
 el('vp-stop').disabled=stopped&&stopState!=='unconfirmed'||closed;
 el('vp-refresh').setAttribute('aria-disabled',String(stopState==='pending'));
 el('vp-recheck').setAttribute('aria-disabled',String(stopState==='pending'));
 el('vp-recheck').hidden=closed||!(stopped||page&&(!recognized||page.watchProblem));
 el('vp-manual-wrap').hidden=true;
 el('vp-manual').value='';paintLinkFeedback(officialFeedback()||'');
 const evidence=ctx?.evidence;
 el('vp-evidence-text').textContent=page?.error||(
  ctx?'来源：'+(ctx.titleSource||'none')+' · 标题可信度：'+(ctx.titleConfidence||'none')+
  ' · 集数可信度：'+(ctx.episodeConfidence||'none')+
  ' · 标题依据：'+(evidence?.title||'无')+' · 集数依据：'+(evidence?.episode||'无')+
  ' · 页面版本：'+(ctx.contentRevision||'未确认')+
  (ctx.partial?' · iframe 未全面检测':'')+
  (page?.watchProblem?' · 自动监听不可用，请手动重新识别':''):'没有来自可信 Host 的 DOM 证据');
 syncMemberProvider();
 refreshSources();
}
function classify(error){
 const code=String(error?.code||''),message=String(error?.message||'无法读取网页').slice(0,130);
 if(code==='E_VIDEO_SITE_ACCESS'||code==='E_VIDEO_TRUST'||/权限|授权|permission/i.test(message))
  return '网站访问或官方安装权限不足，请检查 Chrome 扩展权限';
 if(code==='E_DOCUMENT_STALE'||code==='E_VIDEO_TARGET')
  return '视频网页正在切换，旧识别结果已废弃，请重试';
 return code?code+'：'+message:message;
}
async function refresh({resume=false}={}){
 if(closed||stopState==='pending'||stopped&&!resume)return;
 if(eventTimer!==null){clearTimeout(eventTimer);eventTimer=null;}
 if(resume){stopped=false;stopState=null;}
 const ticket=++pageEpoch;
 orchestrator.cancel('DOCUMENT_CHANGE');page=null;paintPage();
 let watchProblem=false;
 try{
  try{const watch=await request('videoSVIP.watch',{});watchProblem=watch?.watching!==true;}
  catch{watchProblem=true;}
  if(ticket!==pageEpoch||closed||stopped)return;
  let ctx,outcomeAtInspect;
  do{
   outcomeAtInspect=officialOutcomeChange;
   ctx=await request('videoSVIP.inspect',{});
   if(ticket!==pageEpoch||closed||stopped)return;
  }while(outcomeAtInspect!==officialOutcomeChange);
  if(!ctx||!['recognized','needs-confirmation','unrecognized','unsupported','changing'].includes(ctx.recognitionState)||
    ctx.title!==null&&typeof ctx.title!=='string'||
    !(ctx.episode==='unknown'||ctx.episode&&typeof ctx.episode.label==='string'))
   throw Error('Host 返回了无效的视频识别结果');
  page={context:ctx,url:ctx.recognitionState==='recognized'&&ctx.title?safeUrl(ctx.canonicalPageUrl):null,watchProblem};
  const destination=page.url?.href;
  if(destination){
   const marker=validOpenReceipt(ctx.officialOutcomeId)?ctx.officialOutcomeId:null;
   if(ctx.officialOutcome==='unknown'&&(!marker||marker!==observedOfficial.get(destination)))
    uncertainOfficial.set(destination,marker);
   else if(uncertainOfficial.has(destination))uncertainOfficial.set(destination,null);
  }
  if(!officialRetryVerified())verifiedUnknown=null;
  orchestrator.cancel('IDLE'); // fresh recognised document, no playback claim yet
  paintPage();
 }catch(error){
  if(ticket!==pageEpoch||closed||stopped)return;
  verifiedUnknown=null;
  page=error?.code==='E_DOCUMENT_UNRESOLVED'?{pending:true}:{error:classify(error)};
  paintPage();
 }
}
function invalidateAndSchedule(){
 if(closed||stopped)return;
 verifiedUnknown=null;
 ++pageEpoch;orchestrator.cancel('DOCUMENT_CHANGE');page=null;paintPage();
 if(eventTimer!==null)clearTimeout(eventTimer);
 eventTimer=setTimeout(()=>{eventTimer=null;void refresh();},230);
}
async function stop(){
 if(closed||stopped&&stopState!=='unconfirmed')return;
 // An open can outlive re-identification and still belong to this Stop.
 if(!stopped&&officialOperation){
  const {epoch,settledEpoch,feedback,episodeName}=officialOperation;
  if(epoch===pageEpoch||settledEpoch===pageEpoch||feedback===null)
   officialOperation.stopFeedbackPrefix=epoch===pageEpoch?'':'上一次开页（'+episodeName+'）：';
 }
 verifiedUnknown=null;
 stopped=true;stopState='pending';++pageEpoch;orchestrator.cancel('STOPPED');
 if(eventTimer!==null){clearTimeout(eventTimer);eventTimer=null;}
 const hadFocus=document.activeElement===el('vp-stop');
 page=null;paintPage();
 if(hadFocus)el('vp-recheck').focus();
 try{stopState=(await request('videoSVIP.stop',{}))?.stopped===true?null:'unconfirmed';}
 catch{stopState='unconfirmed';}
 if(!closed)paintPage();
}
async function openOfficial(){
 const destination=page?.url?.href,revision=page?.context?.contentRevision,epoch=pageEpoch;
 const retryUnknown=officialRetryVerified();
 if(!destination||!revision||page.watchProblem||officialOperation?.feedback===null||
   uncertainOfficial.has(destination)&&!retryUnknown||stopped||closed)return;
 const retryMarker=retryUnknown?verifiedUnknown.marker:null;
 verifiedUnknown=null;
 const {title,episode}=page.context;
 const episodeName=[title,episode?.label].filter(Boolean).join(' · ');
 const operation=officialOperation={epoch,episodeName,feedback:null,stopFeedbackPrefix:null};
 let receipt;
 paintLinkFeedback();paintOfficialState();
 try{
  const result=await request('videoSVIP.openOfficial',retryMarker?{revision,retryUnknown:retryMarker}:{revision});
  if(result?.targetObserved!==true&&result?.preview!==true)
   throw Object.assign(Error('Chrome 未确认原站标签页，请核对实际结果。'),{code:'E_OUTCOME_UNKNOWN'});
  ++officialOutcomeChange;
  uncertainOfficial.delete(destination);
  operation.observed=result.targetObserved===true;
  operation.feedback=result.targetObserved===true?'已检测到同一剧集的原站标签页。':'预览已核对原站地址。';
  if(result.targetObserved===true&&result.preview!==true&&validOpenReceipt(result.receipt)){
   receipt=result.receipt;
   observedOfficial.set(destination,receipt);
  }
 }catch(error){
  if(error?.code==='E_OUTCOME_UNKNOWN'){
   ++officialOutcomeChange;
   observedOfficial.delete(destination);
   uncertainOfficial.set(destination,null);
   operation.outcomeUnknown=true;
   operation.feedback='';
  }else if(error?.code==='E_VIDEO_OPEN_CANCELLED'){
   operation.feedback='本次打开已取消，未提交开页。';
   if(uncertainOfficial.has(destination))operation.feedback+='上次打开结果仍待核对。';
  }else{
   operation.feedback='无法打开原站。'+classify(error);
   if(error?.code==='E_VIDEO_WATCH_UNAVAILABLE'&&epoch===pageEpoch&&!closed){
    page.watchProblem=true;
    paintPage();
   }
  }
 }
 operation.settledEpoch=pageEpoch;
 if(!closed){
  const feedback=officialFeedback();
  if(feedback)paintLinkFeedback(feedback);
  paintOfficialState();
  if(operation.outcomeUnknown&&epoch===pageEpoch&&!stopped)void refresh();
  if(receipt){
   // A lost acknowledgment leaves the Host's unknown guard in place.
   try{await request('videoSVIP.acknowledgeOpen',{receipt});}catch{}
  }
 }
}
async function share(){
 if(!page?.context?.siteId||!page.url||stopped)return;
 const ticket=++copyEpoch,epoch=pageEpoch;
 const isCurrent=()=>!closed&&!stopped&&ticket===copyEpoch&&epoch===pageEpoch;
 const address=shareUrl(page.url);
 try{
  if(!globalThis.navigator?.clipboard?.writeText)throw Error('clipboard unavailable');
  await globalThis.navigator.clipboard.writeText(address);
  if(isCurrent())paintLinkFeedback('已复制原站视频链接。');
 }catch{
  if(!isCurrent())return;
  el('vp-manual-wrap').hidden=false;el('vp-manual').value=address;
  el('vp-manual').focus();el('vp-manual').select();
  paintLinkFeedback('无法访问剪贴板，请复制已选中的链接。');
 }
}
function validDate(input){
 if(typeof input!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(input))return false;
 const parsed=new Date(input+'T00:00:00Z');
 return !Number.isNaN(parsed.getTime())&&parsed.toISOString().slice(0,10)===input;
}
function validRecords(rows){
 return Array.isArray(rows)&&rows.length<=PROVIDERS.length&&new Set(rows.map(r=>r?.id)).size===rows.length&&
  rows.every(r=>r&&Object.keys(r).sort().join(',')==='expiry,id'&&PROVIDERS.some(p=>p.id===r.id)&&validDate(r.expiry));
}
function memberName(id){return PROVIDERS.find(p=>p.id===id)?.name||'';}
function localDate(){
 const now=new Date();
 const year=String(now.getFullYear()).padStart(4,'0');
 const month=String(now.getMonth()+1).padStart(2,'0');
 const day=String(now.getDate()).padStart(2,'0');
 return year+'-'+month+'-'+day;
}
function syncMemberProvider(){
 if(!storageReady||memberDirty||writing)return;
 const site=page?.context?.siteId;
 if(followMemberPage&&memberName(site))selectedMemberProvider=site;
 const record=memberRecords.find(row=>row.id===selectedMemberProvider);
 el('vp-member-provider').value=selectedMemberProvider;
 el('vp-member-expiry').value=record?.expiry||'';
 el('vp-member-save').textContent=record?'更新日期':'保存日期';
}
function selectMemberProvider(id){
 if(!storageReady||writing||memberDirty||!memberName(id)){
  el('vp-member-provider').value=selectedMemberProvider;
  if(storageReady&&memberDirty&&!writing)flash('请先保存或取消当前编辑，未切换记录。','error');
  return false;
 }
 followMemberPage=false;
 selectedMemberProvider=id;
 syncMemberProvider();flash();
 return true;
}
function paintMemberControls(){
 el('vp-member-save').disabled=!storageReady||writing;
 el('vp-member-provider').disabled=!storageReady||writing;
 const cancel=el('vp-member-cancel');
 cancel.hidden=!storageReady||!memberDirty;
 cancel.disabled=writing;
}
function renderRecords(){
 const target=el('vp-member-list');target.replaceChildren();
 paintMemberControls();
 if(!storageReady){target.textContent='会员记录暂不可写；请检查本机存储。';return;}
 if(!memberRecords.length){const empty=document.createElement('p');empty.className='vp-empty';empty.textContent='尚未登记会员到期日期。';target.append(empty);}
 const today=Date.parse(localDate()+'T00:00:00Z');
 for(const record of [...memberRecords].sort((a,b)=>a.expiry.localeCompare(b.expiry))){
  const row=document.createElement('div');row.className='vp-member-row';
  const info=document.createElement('div');info.className='vp-member-info';
  const name=document.createElement('strong');name.textContent=memberName(record.id);
  const expiry=document.createElement('time');expiry.setAttribute('datetime',record.expiry);expiry.textContent=record.expiry;
  const days=(Date.parse(record.expiry+'T00:00:00Z')-today)/86400000;
  const status=document.createElement('span');status.className='vp-member-status';
  status.dataset.kind=days<0?'error':days<=7?'warn':'neutral';
  status.textContent=days<0?'已过期':days===0?'今天到期':days===1?'明天到期':days+' 天后到期';
  info.append(name,expiry,status);
  const edit=document.createElement('button');edit.type='button';edit.textContent='编辑';
  edit.setAttribute('aria-label','编辑 '+memberName(record.id)+' 的到期日期');
  edit.disabled=writing;edit.addEventListener('click',()=>{
   if(selectMemberProvider(record.id))el('vp-member-expiry').focus();
  });
  const remove=document.createElement('button');remove.type='button';remove.textContent='×';
  remove.title='删除记录';remove.setAttribute('aria-label','删除 '+memberName(record.id)+' 的记录');
  remove.disabled=writing;remove.addEventListener('click',()=>void removeMember(record.id));
  row.append(info,edit,remove);target.append(row);
 }
}
async function restoreMembers(){
 try{
  const read=await request('storage.get',{key:'memberships',withEtag:true});
  if(typeof read?.etag!=='string'||!/^[0-9a-f]{64}$/.test(read.etag))throw Error('存储版本不可核验');
  const rows=read.value===null?[]:read.value;
  if(!validRecords(rows))throw Error('已有记录格式异常，禁止覆盖');
  memberRecords=rows;etag=read.etag;storageReady=true;renderRecords();refreshSources();
  syncMemberProvider();
 }catch(error){storageReady=false;renderRecords();flash('本机存储读取失败：'+String(error.message||error).slice(0,120),'error');}
}
async function writeMembers(next,success,saveDraft=false){
 if(!storageReady||writing||!validRecords(next))return;
 const draftRevision=memberDraftRevision;
 if(saveDraft)memberDirty=true;
 writing=true;reportMemberState();renderRecords();
 try{
  const result=await request('storage.set',{key:'memberships',value:next,ifMatch:etag});
  if(typeof result?.etag!=='string'||!/^[0-9a-f]{64}$/.test(result.etag))throw Error('保存结果不可核验');
  memberRecords=next;etag=result.etag;flash(success);
  if(saveDraft&&draftRevision===memberDraftRevision)memberDirty=false;
 }catch(error){
  flash('未确认保存成功；为避免覆盖其他窗口更改，请重开工具核对：'+String(error?.message||error).slice(0,120),'error');
  storageReady=false;
  memberDirty=true;
 }finally{writing=false;reportMemberState();syncMemberProvider();renderRecords();refreshSources();}
}
async function removeMember(id){
 if(!storageReady||writing)return;
 await writeMembers(memberRecords.filter(row=>row.id!==id),'记录已从本机移除。');
}
function saveMember(event){
 event.preventDefault();if(!storageReady||writing)return;
 const id=selectedMemberProvider,expiry=el('vp-member-expiry').value;
 if(!PROVIDERS.some(p=>p.id===id)||!validDate(expiry)){flash('请选择网站和有效的到期日期。','error');return;}
 const next=[...memberRecords.filter(row=>row.id!==id),{id,expiry}];
 void writeMembers(next,'到期日期已保存到本机（未验证真实会员权益）。',true);
}
el('vp-member-provider').addEventListener('change',event=>selectMemberProvider(event.currentTarget.value));
el('vp-member-expiry').addEventListener('input',()=>{
 ++memberDraftRevision;memberDirty=true;reportMemberState();paintMemberControls();
});
el('vp-member-cancel').addEventListener('click',()=>{
 if(!storageReady||writing||!memberDirty)return;
 ++memberDraftRevision;memberDirty=false;
 syncMemberProvider();reportMemberState();paintMemberControls();flash();
 el('vp-member-expiry').focus();
});
// The opaque sandbox forbids native form navigation; save through Storage RPC.
el('vp-member-save').addEventListener('click',saveMember);
el('vp-member-form').addEventListener('submit',saveMember);
for(const tab of root.querySelectorAll('[data-vp-tab]'))tab.addEventListener('click',()=>{
 const mode=tab.dataset.vpTab;
 for(const control of root.querySelectorAll('[data-vp-tab]'))control.setAttribute('aria-pressed',String(control.dataset.vpTab===mode));
 el('vp-watch').hidden=mode!=='watch';el('vp-member').hidden=mode!=='member';
 if(mode==='member'&&storageReady)renderRecords();
});
el('vp-refresh').addEventListener('click',()=>void refresh({resume:true}));
el('vp-recheck').addEventListener('click',()=>{
 if(stopState==='pending')return;
 if(document.activeElement===el('vp-recheck'))el('vp-refresh').focus();
 void refresh({resume:true});
});
el('vp-stop').addEventListener('click',stop);
el('vp-open').addEventListener('click',()=>void openOfficial());
el('vp-open-recover').addEventListener('click',async()=>{
 const destination=page?.url?.href,revision=page?.context?.contentRevision;
 if(closed||stopped||officialOperation?.feedback===null||!revision||!uncertainOfficial.has(destination))return;
 const marker=uncertainOfficial.get(destination);
 el('vp-refresh').focus({preventScroll:true});
 if(marker===null){
  const recoveryEpoch=pageEpoch+1;
  await refresh();
  if(closed||stopped||pageEpoch!==recoveryEpoch||page?.url?.href!==destination||
     page.context.contentRevision!==revision||uncertainOfficial.get(destination)!==null||
     page.context.officialOutcome==='unknown')return;
 }
 verifiedUnknown={destination,revision,marker};
 paintOfficialState();
});
el('vp-copy').addEventListener('click',()=>void share());
el('vp-source-play')?.addEventListener('click',()=>{
 const state=orchestrator.readback();
 const recover=['NEEDS_USER_ACTION','UNKNOWN'].includes(state.status);
 const row=sourceRows.find(row=>row.playable&&(!recover||row.source.sourceId===state.sourceId));
 if(row)startOwned(row.source.sourceId,{allowFallback:!recover});
});
root.addEventListener('opendesk-page-changed',invalidateAndSchedule);
window.addEventListener('focus',()=>{
 if(page?.pending||page?.error)invalidateAndSchedule();
});
window.addEventListener('pagehide',()=>{
 closed=true;stopped=true;++pageEpoch;orchestrator.cancel('CLOSED');
 void request('videoSVIP.stop',{}).catch(()=>{});
 if(eventTimer!==null)clearTimeout(eventTimer);
},{once:true});
void Promise.all([refresh(),restoreMembers()]);
})();
