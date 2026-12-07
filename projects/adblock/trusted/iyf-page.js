import {ADBLOCK_PAGE_PROTOCOL} from './policy.js';
import {iyfPlaybackUrl,IYF_PLAYER_LEASE_MS,IYF_STOP_EVENT} from './iyf-main.js';

const videoSelector='aa-videoplayer vg-player#main-player > video#video_player';
const sameMedia=(a,b)=>a&&b&&a.video===b.video&&a.source===b.source&&a.duration===b.duration;

export function watchIyfPlayer({api,doc,win}){
  if(win.location.origin!=='https://www.iyf.tv')return null;
  let generation=0,receipt=null,pending=false,paused=false,disposed=false;
  const readMedia=()=>{
    const videos=doc.querySelectorAll(videoSelector);
    const video=videos.length===1?videos[0]:null;
    return video?.currentSrc?{video,source:video.currentSrc,duration:video.duration}:null;
  };
  const clear=()=>{
    generation++;receipt=null;
    // Page-world input can stop an existing lease. It cannot grant or renew one.
    doc.dispatchEvent(new win.Event(IYF_STOP_EVENT));
  };
  async function refresh(){
    if(paused||disposed||pending)return;
    const href=iyfPlaybackUrl(win.location.href);
    if(!href){if(receipt)clear();return;}
    pending=true;
    const revision=generation;
    const expires=win.Date.now()+IYF_PLAYER_LEASE_MS;
    const media=readMedia();
    try{
      const response=await api.runtime.sendMessage({protocol:ADBLOCK_PAGE_PROTOCOL,type:'iyf-player'});
      if(revision!==generation||href!==win.location.href||paused||disposed){clear();return;}
      const data=response?.ok===true?response.data:null;
      const attached=['attached','hit'].includes(data?.state);
      if(!attached)clear();
      if(!data||expires<=win.Date.now())return;
      const describesPlayer=attached||data.state==='late';
      if(describesPlayer&&!sameMedia(media,readMedia())||
         attached&&(data.href!==href||data.duration!==media.duration)){
        // The service may have reached the replacement player during the call.
        // Leave its lease intact and wait for a read with a stable media identity.
        receipt=null;return;
      }
      receipt={value:{...data,observedHref:href},media:describesPlayer?media:null,expires};
    }catch{clear();}
    finally{
      pending=false;
    }
  }
  const invalidate=()=>{clear();void refresh();};
  const hide=()=>{paused=true;clear();};
  const show=()=>{paused=false;invalidate();};
  const mediaReady=event=>{if(event.target?.id==='video_player')void refresh();};
  win.addEventListener('popstate',invalidate);
  win.addEventListener('pagehide',hide);
  win.addEventListener('pageshow',show);
  doc.addEventListener('loadedmetadata',mediaReady,true);
  const timer=win.setInterval(refresh,2000);
  void refresh();
  return {invalidate,
    get receipt(){
      if(!receipt||receipt.value.observedHref!==win.location.href||receipt.expires<=win.Date.now()||
         receipt.media&&!sameMedia(receipt.media,readMedia()))return null;
      return receipt.value;
    },
    dispose(){
      disposed=true;clear();win.clearInterval(timer);
      win.removeEventListener('popstate',invalidate);
      win.removeEventListener('pagehide',hide);
      win.removeEventListener('pageshow',show);
      doc.removeEventListener('loadedmetadata',mediaReady,true);
    }};
}
