import * as React from 'react';

const PROTOCOL='opendesk.update-notice.v1';
const STORE='opendesk.update-notice.state.v1';
const empty={records:[],newCount:0,unreadCount:0,actionableCount:0,badgeCount:0,
  browserPendingCount:0,openRequestedAt:0,verified:false,problem:null};

async function call(kind,params={}){
  if(typeof globalThis.chrome?.runtime?.sendMessage!=='function')throw Error('更新状态暂不可用');
  let timer;
  try{
    const reply=await Promise.race([chrome.runtime.sendMessage({protocol:PROTOCOL,kind,...params}),
      new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('更新检查响应超时')),20000);})]);
    if(!reply?.ok)throw Object.assign(Error(reply?.error?.message||reply?.error?.code||'更新状态响应异常'),
      {code:reply?.error?.code});
    return reply.data;
  }finally{clearTimeout(timer);}
}

// The trusted shell consumes only the verified status projection for its
// existing badge and inline update rows. There is no standalone history panel
// or user-facing reminder-preference surface.
export function useUpdateNoticeController(onOpenRequested=()=>{},{enabled=true}={}){
  const [state,setState]=React.useState(empty);
  const mounted=React.useRef(false),refreshing=React.useRef(null),dirty=React.useRef(false);
  const freshPending=React.useRef(false);
  const openRef=React.useRef(onOpenRequested);
  const handledOpen=React.useRef(0);
  openRef.current=onOpenRequested;
  const refresh=React.useCallback(({fresh=false}={})=>{
    if(!enabled)return Promise.resolve();
    freshPending.current||=fresh;
    if(refreshing.current){dirty.current=true;return refreshing.current;}
    const pending=(async()=>{
      do{
        dirty.current=false;
        const force=freshPending.current;freshPending.current=false;
        try{
          const next=await call('list',force?{fresh:true}:{});
          if(!mounted.current)return;
          setState(next);
          if(next.openRequestedAt>0&&next.openRequestedAt!==handledOpen.current){
            handledOpen.current=next.openRequestedAt;
            openRef.current?.(next);
            void call('clear-open').catch(()=>{});
          }
        }catch(error){
          if(mounted.current){
            const problem=String(error?.code||error?.message||error).slice(0,160);
            setState(previous=>({...previous,verified:false,problem,newCount:0,
              unreadCount:0,actionableCount:0,badgeCount:0}));
          }
        }
      }while(dirty.current&&mounted.current);
    })().finally(()=>{refreshing.current=null;});
    refreshing.current=pending;
    return pending;
  },[enabled]);
  React.useEffect(()=>{
    if(!enabled)return;
    mounted.current=true;void refresh();
    const listener=(changes,area)=>{
      if(area==='local'&&changes[STORE])void refresh();
    };
    const changes=globalThis.chrome?.storage?.onChanged;
    changes?.addListener(listener);
    return ()=>{mounted.current=false;changes?.removeListener(listener);};
  },[enabled,refresh]);
  React.useEffect(()=>{
    if(!enabled||!state.verified||!state.expiresAt)return;
    const remaining=Date.parse(state.expiresAt)-Date.now();
    const invalidate=()=>setState(previous=>({...previous,verified:false,
      problem:'E_UPDATE_INDEX_EXPIRED',newCount:0,unreadCount:0,actionableCount:0,badgeCount:0}));
    if(!Number.isFinite(remaining)||remaining<=0){invalidate();return;}
    const timer=setTimeout(invalidate,remaining);
    return ()=>clearTimeout(timer);
  },[enabled,state.verified,state.expiresAt]);
  return {state,refresh};
}
