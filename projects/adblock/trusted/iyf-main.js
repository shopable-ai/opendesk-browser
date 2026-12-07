export const IYF_PLAYER_ORIGIN='https://www.iyf.tv';
export const IYF_STOP_EVENT='opendesk:adblock:iyf-stop';
export const IYF_PLAYER_LEASE_MS=6500;

export function iyfPlaybackUrl(value){
  try{
    const url=new URL(value);
    return url.origin===IYF_PLAYER_ORIGIN&&/^\/play\/[^/]+\/?$/.test(url.pathname)?url.href:null;
  }catch{return null;}
}

// Chrome serializes this fixed function into MAIN. It closes over no imports.
export function applyIyfPlayerRule({href,authority,expires}){
  const slot=Symbol.for('opendesk.adblock.iyf-player.v1');
  const stopEvent='opendesk:adblock:iyf-stop';
  const now=Date.now;
  const old=window[slot];
  const eligibleRoute=()=>window.top===window&&location.href===href&&
    location.origin==='https://www.iyf.tv'&&/^\/play\/[^/]+\/?$/.test(location.pathname);
  if(!eligibleRoute()||expires<=now())return {state:'stale'};

  function readPlayer(){
    const hosts=document.querySelectorAll('aa-videoplayer');
    if(hosts.length!==1)return null;
    const host=hosts[0];
    const players=host.querySelectorAll('vg-player#main-player > video#video_player');
    if(players.length!==1)return null;
    const context=host.__ngContext__;
    const view=Array.isArray(context)?context:context?.lView;
    const parts=Array.isArray(view)?view.filter(x=>x&&x.api?.component===x&&
      typeof x.pgmp?.needToShow==='function'&&Array.isArray(x.pgmp.pointToshow)):[];
    if(parts.length!==1)return null;
    const component=parts[0],video=players[0],scheduler=component.pgmp;
    return {component,video,scheduler,source:video.currentSrc,media:component.api.getPlayMedia,
      points:scheduler.pointToshow};
  }

  const samePlayer=(a,b)=>a&&b&&a.component===b.component&&a.video===b.video&&
    a.scheduler===b.scheduler&&a.source===b.source&&a.media===b.media&&a.points===b.points;
  let player;
  try{player=readPlayer();}catch{old?.stop();return {state:'unsupported'};}
  if(old?.href===href&&old.authority===authority&&samePlayer(old.player,player)&&old.current()){
    return old.renew(expires);
  }
  old?.stop();
  if(!player)return {state:'waiting'};
  const {component,video,scheduler,source,points}=player;
  if(!source||video.readyState<1||!Number.isFinite(video.duration)||
     component.api.getPlayMedia?.isAd!==false||!Array.isArray(scheduler.dataList)||
     scheduler.dataList.length===0||points.length===0)return {state:'waiting'};
  if(!points.every((point,index)=>Number.isFinite(point?.point)&&point.point>0&&
     point.point<video.duration&&typeof point.played==='boolean'&&
     (index===0||points[index-1].point<point.point)))return {state:'unsupported'};
  const armed=new Map(points.filter(point=>!point.played&&video.currentTime<point.point)
    .map(point=>[point,point.point]));
  if(!armed.size||scheduler.isPlayingAds||scheduler.attenpToPlay)return {state:'late'};

  const original=scheduler.needToShow;
  const own=Object.getOwnPropertyDescriptor(scheduler,'needToShow');
  // Recognize the observed scheduler contract before replacing its call.
  const code=Function.prototype.toString.call(original);
  if(own&&!own.configurable||!['this.pointToshow','this.attenpToPlay','this.play()'].every(x=>code.includes(x)))
    return {state:'unsupported'};
  const instance=crypto.randomUUID();
  const hits=new Map();
  let deadline=expires,timer=null,stopped=false;
  const current=()=>!stopped&&deadline>now()&&scheduler.needToShow===filtered;
  const snapshot=()=>({state:hits.size?'hit':'attached',instance,duration:video.duration,
    attachedAt,hits:[...hits.values()]});
  const attachedAt=video.currentTime;

  function filtered(time){
    try{
      if(this===scheduler&&current()&&eligibleRoute()&&
         samePlayer(player,readPlayer())&&component.api.getPlayMedia?.isAd===false&&
         !scheduler.attenpToPlay&&!scheduler.isPlayingAds&&scheduler.dataList.length&&
         Number.isFinite(time)&&Math.abs(time-video.currentTime)<2){
        // Mirror the site's selection of the latest crossed point. A point
        // that was already due at attachment remains the site's to handle.
        const point=points.findLast(value=>time>value.point);
        if(point&&!point.played&&armed.get(point)===point.point){
          if(!hits.has(point))hits.set(point,{point:point.point,time:video.currentTime});
          return;
        }
      }
    }catch{stop();}
    return Reflect.apply(original,this,arguments);
  }

  function stop(){
    stopped=true;
    clearTimeout(timer);
    document.removeEventListener(stopEvent,stop);
    window.removeEventListener('pagehide',stop);
    if(scheduler.needToShow===filtered){
      if(own)Object.defineProperty(scheduler,'needToShow',own);
      else delete scheduler.needToShow;
    }
    if(window[slot]===rule)delete window[slot];
  }

  function renew(next){
    deadline=next;
    clearTimeout(timer);
    timer=setTimeout(stop,Math.max(0,deadline-now()));
    return snapshot();
  }

  const rule={href,authority,player,current,renew,stop};
  try{
    Object.defineProperty(scheduler,'needToShow',{configurable:true,value:filtered,
      enumerable:own?.enumerable??false,writable:true});
    Object.defineProperty(window,slot,{configurable:true,value:rule});
    document.addEventListener(stopEvent,stop);
    window.addEventListener('pagehide',stop);
    return renew(expires);
  }catch{stop();return {state:'unsupported'};}
}
