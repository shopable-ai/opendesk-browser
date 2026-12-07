import test from 'node:test';
import assert from 'node:assert/strict';
import {runInNewContext} from 'node:vm';
import {applyIyfPlayerRule,iyfPlaybackUrl,IYF_PLAYER_LEASE_MS,IYF_STOP_EVENT} from '../trusted/iyf-main.js';
import {watchIyfPlayer} from '../trusted/iyf-page.js';

const href='https://www.iyf.tv/play/series?id=episode';
const fixture=()=>{
  function player(){
    const video={readyState:4,duration:1243.563,currentTime:617,currentSrc:'blob:episode'};
    const scheduler={pointToshow:[{point:621,played:false}],dataList:[{}],plays:0,
      play(){this.plays++;},
      needToShow(time){
        const point=this.pointToshow.findLast(cue=>time>cue.point);
        if(point&&!point.played&&!this.attenpToPlay){point.played=true;this.play();}
      }};
    const component={pgmp:scheduler,api:{getPlayMedia:{isAd:false}}};
    component.api.component=component;
    const host={__ngContext__:[component],querySelectorAll:()=>[video]};
    return {host,video,scheduler,component};
  }
  let active=player(),now=1000,instance=0;
  const document=new EventTarget(),window=new EventTarget();
  window.top=window;
  document.querySelectorAll=()=>[active.host];
  const ctx={window,document,location:new URL(href),Date:{now:()=>now},
    crypto:{randomUUID:()=>String(++instance)},setTimeout:()=>1,clearTimeout:()=>{}};
  function apply(authority='epoch:revision'){
    ctx.input={href:ctx.location.href,authority,expires:now+6500};
    return runInNewContext('('+applyIyfPlayerRule.toString()+')(input)',ctx);
  }
  return {ctx,apply,get current(){return active;},replace:()=>{active=player();},
    elapse:ms=>{now+=ms;},stop:()=>document.dispatchEvent(new Event(IYF_STOP_EVENT))};
};

test('only the exact HTTPS playback route is eligible',()=>{
  assert.equal(iyfPlaybackUrl(href),href);
  for(const url of ['http://www.iyf.tv/play/series','https://iyf.tv/play/series',
    'https://www.iyf.tv.example.net/play/series','https://www.iyf.tv/play/','https://www.iyf.tv/'])
    assert.equal(iyfPlaybackUrl(url),null);
});

test('a fixed rule handles the current scheduler without consuming its cue',()=>{
  const f=fixture(),{scheduler,video}=f.current;
  const original=scheduler.needToShow;
  const attached=f.apply();
  assert.equal(attached.state,'attached');
  scheduler.needToShow(617);
  video.currentTime=621.55;
  scheduler.needToShow(video.currentTime);
  video.currentTime=656;
  scheduler.needToShow(video.currentTime);
  const receipt=f.apply();
  assert.equal(receipt.state,'hit');
  assert.equal(receipt.instance,attached.instance);
  assert.equal(receipt.hits.length,1);
  assert.equal(receipt.hits[0].time,621.55);
  assert.equal(scheduler.pointToshow[0].played,false);
  f.stop();
  assert.equal(scheduler.needToShow,original);
  scheduler.needToShow(video.currentTime);
  assert.equal(scheduler.plays,1);
  assert.equal(f.apply().state,'late');
});

test('authorization, route and player changes retire receipts and stale methods',()=>{
  const f=fixture();
  const initial=f.apply();
  const original=f.current;
  f.replace();
  const replacement=f.apply();
  assert.notEqual(replacement.instance,initial.instance);
  assert.equal(replacement.hits.length,0);
  original.scheduler.needToShow(621.7);
  assert.equal(original.scheduler.plays,1);
  const newAuthority=f.apply('new-approval');
  assert.notEqual(newAuthority.instance,replacement.instance);
  f.ctx.location.search='?id=next-episode';
  f.current.video.currentTime=622;
  f.current.scheduler.needToShow(622);
  assert.equal(f.current.scheduler.plays,1);
  assert.equal(f.apply().state,'late');
});

test('expired leases forward site calls even when the cleanup timer is throttled',()=>{
  const f=fixture();
  f.apply();
  f.elapse(7000);
  f.current.video.currentTime=621.8;
  f.current.scheduler.needToShow(621.8);
  assert.equal(f.current.scheduler.plays,1);
  assert.equal(f.apply().state,'late');
});

function pageFixture(t){
  const doc=new EventTarget(),win=new EventTarget(),requests=[];
  let video={currentSrc:'blob:episode',duration:1243.563};
  let now=1000,poll,stops=0;
  Object.assign(win,{location:new URL(href),Event,Date:{now:()=>now},
    setInterval:task=>{poll=task;return 1;},clearInterval:()=>{poll=null;}});
  doc.querySelectorAll=()=>[video];
  doc.addEventListener(IYF_STOP_EVENT,()=>{stops++;});
  const watcher=watchIyfPlayer({doc,win,api:{runtime:{sendMessage:()=>
    new Promise(resolve=>requests.push(resolve))}}});
  t.after(()=>watcher.dispose());
  const deliver=async(instance,state='hit')=>{
    const finish=requests.shift();
    assert.equal(typeof finish,'function');
    finish({ok:true,data:{state,instance,href:win.location.href,duration:video.duration,
      documentId:'document',authority:'approval:0',hits:[{point:621,time:621.5}]}});
    await Promise.resolve();
  };
  return {watcher,win,deliver,poll:()=>poll(),replace:()=>{video={...video};},
    changeSource:()=>{video.currentSrc='blob:replacement';},
    elapse:ms=>{now+=ms;},get pending(){return requests.length;},get stops(){return stops;}};
}

test('a hit immediately stops identifying a replaced video or source on the same URL',async t=>{
  const f=pageFixture(t);
  await f.deliver('first');
  assert.equal(f.watcher.receipt?.instance,'first');
  const old=f.poll();
  f.replace();
  assert.equal(f.watcher.receipt,null);
  await f.deliver('first');
  await old;
  assert.equal(f.watcher.receipt,null);
  const current=f.poll();
  await f.deliver('second','attached');
  await current;
  assert.equal(f.watcher.receipt?.instance,'second');
  f.changeSource();
  assert.equal(f.watcher.receipt,null);
});

test('a same-document episode change rejects its pending reply and reads the new target',async t=>{
  const f=pageFixture(t);
  f.win.location.search='?id=replacement';
  f.win.dispatchEvent(new Event('popstate'));
  assert.equal(f.watcher.receipt,null);
  assert.equal(f.pending,1);
  await f.deliver('old-episode');
  assert.equal(f.watcher.receipt,null);
  assert.ok(f.stops>0);
  const current=f.poll();
  await f.deliver('current-episode','attached');
  await current;
  assert.equal(f.watcher.receipt?.instance,'current-episode');
  assert.equal(f.watcher.receipt?.observedHref,f.win.location.href);
});

test('an isolated-world hit expires while a trusted renewal is still pending',async t=>{
  const f=pageFixture(t);
  await f.deliver('earlier');
  assert.equal(f.watcher.receipt?.instance,'earlier');
  void f.poll();
  f.elapse(IYF_PLAYER_LEASE_MS);
  assert.equal(f.watcher.receipt,null);
});
