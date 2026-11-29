import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {classifyMedia} from '../trusted/policy.js';
import {hlsAttributes,parseHlsPlaylist} from '../trusted/hls.js';
import {createVideoDownloaderHost} from '../trusted/host.js';

const dir=join(dirname(fileURLToPath(import.meta.url)),'fixtures');
const fixture=async name=>readFile(join(dir,name),'utf8');
const doc=(pageUrl='https://fixture.example/page')=>({status:'available',windowId:3,tabId:8,frameId:0,documentId:'doc-1',
  url:pageUrl,origin:new URL(pageUrl).origin,title:'Fixture'});
const mediaTool={id:'video-downloader',capabilities:['page.mediaDownload']};
const batchTool={...mediaTool,capabilities:[...mediaTool.capabilities,'browser.tabs']};
const tabRef='owned_fixture_1234';
const ownedTarget=(target=doc())=>({tabRef,target:{windowId:target.windowId,tabId:target.tabId,
  documentId:target.documentId,url:target.url,origin:target.origin,incognito:false}});
const batchOptions=(proof=ownedTarget())=>({tool:batchTool,ownedTarget:proof});
const deferred=()=>{let resolve;const promise=new Promise(done=>{resolve=done;});return {promise,resolve};};
function rig({urls=['https://fixture.example/tiny.mp4'],sourceMime='',allowed=true,fetcher,
  actionState='in_progress',exists=true,bytesReceived=100,totalBytes=200,
  pageUrl='https://fixture.example/page',preferences=new Map(),sources}={}){
  let target=doc(pageUrl),failDoc=false,admit=true,downloadId=100,downloadCalls=0,cancelled=[],permissionsSeen=[],submitted=[];
  let resultsState={state:actionState,exists,bytesReceived,totalBytes,error:null};
  let exportReady=null;
  const api={
    storage:{local:{
      get:async key=>preferences.has(key)?{[key]:structuredClone(preferences.get(key))}:{},
      set:async values=>{for(const [key,value] of Object.entries(values))preferences.set(key,structuredClone(value));}
    }},
    permissions:{contains:async value=>{permissionsSeen.push(value.origins);return allowed;}},
    webNavigation:{getAllFrames:async()=>[{frameId:0,documentId:target.documentId,
      url:target.url,documentLifecycle:'active'}]},
    scripting:{executeScript:async()=>[{frameId:0,documentId:target.documentId,
      result:sources??urls.map(url=>({url,mime:sourceMime,playing:true}))}]},
    downloads:{
      download:async options=>{downloadCalls++;submitted.push(options);return downloadId;},
      search:async({id})=>[{id,...resultsState}],
      cancel:async id=>{cancelled.push(id);}
    }
  };
  const currentPageTarget={
    capture:()=>({...target}),
    revalidate:async old=>{
      if(failDoc||!old||['windowId','tabId','frameId','documentId','url','origin'].some(key=>old[key]!==target[key]))
        throw Object.assign(new Error('changed'),{code:'E_DOCUMENT_STALE'});
    }
  };
  let counter=0;
  const host=createVideoDownloaderHost({
    api,currentPageTarget,fetcher,
    uuid:()=>String(++counter).padStart(8,'0'),
    clock:()=>1234
  });
  const request=(operation,payload={},options={})=>host.request({
    tool:mediaTool,
    operation,payload,assertCurrent:()=>{},
    assertInstalled:async()=>{if(!admit)throw Object.assign(new Error('revoked'),{code:'E_MEDIA_TRUST'});},
    ...options
  });
  return {request,host,api,currentPageTarget,refuse:()=>{admit=false;},
    setTarget:next=>{target=next;},
    navigate:()=>{target={...target,documentId:'doc-2'};failDoc=true;},
    state:v=>{resultsState={...resultsState,...v};},
    setDownload:fn=>{api.downloads.download=fn;},
    get calls(){return downloadCalls;},
    get cancelled(){return cancelled;},
    get submitted(){return submitted;},
    get permissionsSeen(){return permissionsSeen;}
  };
}

test('classify MP4 WebM HLS DASH with strict HTTP(S) and same-origin boundary',()=>{
  assert.equal(classifyMedia('https://fixture.example/x.mp4?signature=not-stored','','https://fixture.example').format,'mp4');
  assert.equal(classifyMedia('https://fixture.example/x.webm','','https://fixture.example').format,'webm');
  assert.equal(classifyMedia('https://fixture.example/master.m3u8','','https://fixture.example').format,'hls');
  assert.equal(classifyMedia('https://fixture.example/live.mpd','','https://fixture.example').format,'dash');
  assert.equal(classifyMedia('https://cdn.example/x.mp4','','https://fixture.example').allowed,false);
  assert.equal(classifyMedia('blob:https://fixture.example/x','','https://fixture.example'),null);
  assert.equal(classifyMedia('file:///private/movie.mp4','','https://fixture.example'),null);
  assert.equal(classifyMedia('https://user:password@fixture.example/x.mp4','','https://fixture.example'),null);
});
test('parse HLS master resolution, bandwidth and audio groups',async()=>{
  const parsed=parseHlsPlaylist(await fixture('master.m3u8'));
  assert.equal(parsed.kind,'master');
  assert.equal(parsed.variants.length,2);
  assert.equal(parsed.variants[0].resolution,'160x90');
  assert.equal(parsed.variants[1].bandwidth,320000);
  assert.equal(parsed.audio[0].group,'a');
  assert.equal(parsed.encryption,'unknown');
  assert.equal(parsed.vod,false);
});
test('HLS media, AES-128 and DRM indicators remain distinct',async()=>{
  const media=parseHlsPlaylist(await fixture('media.m3u8'));
  assert.equal(media.kind,'media');assert.equal(media.segments,1);
  assert.equal(media.vod,true);assert.equal(media.encryption,'clear');
  assert.equal(parseHlsPlaylist(await fixture('encrypted.m3u8')).encryption,'encrypted');
  assert.equal(parseHlsPlaylist(await fixture('drm.m3u8')).encryption,'drm');
  assert.deepEqual(hlsAttributes('RESOLUTION=320x180,BANDWIDTH=420000'),{
    RESOLUTION:'320x180',BANDWIDTH:'420000'
  });
  assert.throws(()=>parseHlsPlaylist('not HLS'),/E_HLS_INVALID/);
});
test('official synthetic MP4 Fixture has real binary container',async()=>{
  const mp4=await readFile(join(dir,'tiny.mp4'));
  assert.ok(mp4.length>500&&mp4.subarray(4,8).toString()==='ftyp');
});
test('localhost native permission omits port but candidate remains exact-origin',async()=>{
  const r=rig({pageUrl:'http://127.0.0.1:43112/index.html',urls:[
    'http://127.0.0.1:43112/tiny.mp4','http://127.0.0.1:43113/tiny.mp4'
  ]});
  const d=await r.request('media.detect');
  assert.ok(r.permissionsSeen.length>0);
  for(const origins of r.permissionsSeen)assert.deepEqual(origins,['http://127.0.0.1/*']);
  assert.equal(d.candidates.length,2);
  assert.equal(d.candidates.filter(x=>x.mode==='ready').length,1);
  assert.equal(d.candidates.filter(x=>x.mode==='detected_only').length,1);
});
test('no video and duplicate URL results',async()=>{
  const empty=rig({urls:[]});
  const none=await empty.request('media.detect');
  assert.equal(none.state,'no-video');assert.equal(none.candidates.length,0);
  const same=rig({urls:['https://fixture.example/tiny.mp4','https://fixture.example/tiny.mp4']});
  const result=await same.request('media.detect');
  assert.equal(result.candidates.length,1);
  assert.equal(result.candidates[0].mode,'ready');
  assert.equal(JSON.stringify(result.candidates).includes('https://'),false,'media URL must not escape trusted host');
});
test('legacy media-only detection omits page metadata even when a video is found',async()=>{
  const pageUrl='https://fixture.example/page?token=private#chapter';
  for(const urls of [[],['https://fixture.example/tiny.mp4']]){
    const r=rig({pageUrl,urls});
    const legacy=await r.request('media.detect');
    assert.deepEqual(Object.keys(legacy).sort(),['candidates','partial','state']);
    assert.equal(legacy.candidates.length,urls.length);
    const named=await r.request('media.detect',{},{tool:batchTool});
    assert.deepEqual({title:named.title,url:named.url},{title:'Fixture',url:pageUrl});
  }
});
test('owned detection requires a scoped capability and trusted proof, and returns only page metadata',async()=>{
  const r=rig({urls:[]});
  const proof=ownedTarget();proof.target.title='Not the captured title';
  for(const payload of [{tabRef:'short'},{tabRef:17},{tabRef:'A'.repeat(161)},{tabRef:tabRef+'\n'},
    {tabRef,url:doc().url},{tabRef,ownedTarget:proof}])
    await assert.rejects(r.request('media.detect',payload,batchOptions(proof)),{code:'E_SCHEMA'});
  await assert.rejects(r.request('media.detect',{tabRef},{ownedTarget:proof}),{code:'E_MEDIA_CAPABILITY'});
  for(const wrong of [null,{...proof,tabRef:'another_fixture_1234'}])
    await assert.rejects(r.request('media.detect',{tabRef},batchOptions(wrong)),{code:'E_TAB_REF_INVALID'});
  assert.equal(r.permissionsSeen.length,0);
  assert.deepEqual(await r.request('media.detect',{tabRef},batchOptions(proof)),{
    state:'no-video',partial:false,candidates:[],title:'Fixture',url:doc().url
  });
});
test('a same-URL page must match the full verified owned top document',async()=>{
  const r=rig(),proof=ownedTarget();
  for(const mismatch of [{tabId:9},{windowId:4},{documentId:'doc-reload'},{url:doc().url+'#changed'},
    {origin:'https://another.example'},{frameId:1},{incognito:true}]){
    const wrong={...proof,target:{...proof.target,...mismatch}};
    await assert.rejects(r.request('media.detect',{tabRef},batchOptions(wrong)),{code:'E_DOCUMENT_STALE'});
  }
  assert.equal(r.permissionsSeen.length,0);
});
test('legacy and owned scans keep the captured page across asynchronous installation admission',async()=>{
  for(const owned of [false,true]){
    const r=rig(),waiting=deferred(),resume=deferred();
    let scripts=0;
    r.api.scripting.executeScript=async()=>{scripts++;return [];};
    const detecting=r.request('media.detect',owned?{tabRef}:{},{
      ...(owned?batchOptions():{}),assertInstalled:async()=>{waiting.resolve();await resume.promise;}
    });
    await waiting.promise;
    r.setTarget({...doc(),documentId:'doc-reload'});
    const rejected=assert.rejects(detecting,{code:'E_DOCUMENT_STALE'});
    resume.resolve();await rejected;
    assert.equal(scripts,0,'replacement document must not be inspected');
  }
});
test('invalidation during admission stops an owned scan before any Chrome read',async()=>{
  const r=rig(),waiting=deferred(),resume=deferred();
  const detecting=r.request('media.detect',{tabRef},{...batchOptions(),assertInstalled:async()=>{
    waiting.resolve();await resume.promise;
  }});
  await waiting.promise;
  r.host.invalidate({pageChanged:true});
  const rejected=assert.rejects(detecting,{code:'E_MEDIA_STALE'});
  resume.resolve();await rejected;
  assert.equal(r.permissionsSeen.length,0);
});
test('an empty scan still revalidates the document before returning its metadata',async()=>{
  const r=rig({urls:[]}),waiting=deferred(),resume=deferred();
  r.api.scripting.executeScript=async()=>{
    waiting.resolve();await resume.promise;
    return [{frameId:0,documentId:'doc-1',result:[]}];
  };
  const detecting=r.request('media.detect',{tabRef},batchOptions());
  await waiting.promise;
  r.setTarget({...doc(),documentId:'doc-reload'});
  const rejected=assert.rejects(detecting,{code:'E_DOCUMENT_STALE'});
  resume.resolve();await rejected;
});
test('a switch away and back cannot publish an empty stale scan or overwrite a newer candidate',async()=>{
  const r=rig(),waiting=deferred(),resume=deferred(),execute=r.api.scripting.executeScript;
  r.api.scripting.executeScript=async()=>{
    waiting.resolve();await resume.promise;
    return [{frameId:0,documentId:'doc-1',result:[]}];
  };
  const detecting=r.request('media.detect',{tabRef},batchOptions());
  await waiting.promise;
  r.setTarget({...doc(),tabId:9,documentId:'doc-other'});r.host.invalidate({pageChanged:true});
  r.setTarget(doc());r.host.invalidate({pageChanged:true});
  r.api.scripting.executeScript=execute;
  const newer=await r.request('media.detect',{tabRef},batchOptions());
  const rejected=assert.rejects(detecting,{code:'E_MEDIA_STALE'});
  resume.resolve();await rejected;
  assert.equal((await r.request('media.start',{candidateId:newer.candidates[0].id})).state,'started');
});
test('MP4 output for direct MP4 preserves the original URL and confirms Chrome completion',async()=>{
  const r=rig();
  const d=await r.request('media.detect');
  const receipt=await r.request('media.start',{candidateId:d.candidates[0].id,output:'mp4'});
  assert.equal(receipt.downloadId,100);
  assert.equal(receipt.state,'started');assert.equal(r.calls,1);
  assert.equal(r.submitted[0].url,'https://fixture.example/tiny.mp4');
  assert.match(r.submitted[0].filename,/\.mp4$/);
  assert.equal((await r.request('media.status',{taskId:receipt.taskId})).state,'in_progress');
  r.state({state:'complete',exists:false,bytesReceived:200,totalBytes:200});
  assert.equal((await r.request('media.status',{taskId:receipt.taskId})).state,'complete_unverified');
  r.state({state:'complete',exists:true,bytesReceived:0,totalBytes:200});
  assert.equal((await r.request('media.status',{taskId:receipt.taskId})).state,'complete_unverified');
  r.state({state:'complete',exists:true,bytesReceived:200,totalBytes:200});
  const completed=await r.request('media.status',{taskId:receipt.taskId});
  assert.equal(completed.state,'complete');
  assert.equal(completed.playbackVerified,false,'file decode was not proven');
});
test('optional filename is a safe bounded stem with an extension from the native media format',async()=>{
  for(const [input,expected] of [
    ['  第 1 集: Sample?*.MP4  ','第 1 集 Sample.webm'],
    ['NUL.txt','_NUL.txt.webm'],['COM¹','_COM¹.webm'],
    ['🎞'.repeat(150),'🎞'.repeat(45)+'.webm'],
    ['<>*? | ','opendesk-video-1234.webm'],['.webm','opendesk-video-1234.webm'],
    [undefined,'opendesk-video-1234.webm']
  ]){
    const r=rig({urls:['https://fixture.example/clip.webm']});
    const {id:candidateId}=(await r.request('media.detect')).candidates[0];
    await r.request('media.start',{candidateId,...(input===undefined?{}:{filename:input})});
    assert.deepEqual(r.submitted,[{url:'https://fixture.example/clip.webm',filename:expected,
      saveAs:false,conflictAction:'uniquify'}]);
  }
});
test('path or traversal input fails before Chrome without consuming the candidate',async()=>{
  const r=rig(),{id:candidateId}=(await r.request('media.detect')).candidates[0];
  for(const filename of ['..',' .  ','../outside','..\\outside','folder/name','/absolute',
    'C:drive-relative','C:\\absolute','%2e%2e','..%252foutside',null,1])
    await assert.rejects(r.request('media.start',{candidateId,filename}),{code:'E_SCHEMA'});
  assert.equal(r.calls,0);
  await r.request('media.start',{candidateId,filename:'Episode 1.2'});
  assert.equal(r.submitted[0].filename,'Episode 1.2.mp4');
});
test('status reports only the matching Chrome download basename, never the proposed name or a directory',async()=>{
  const r=rig(),{id:candidateId}=(await r.request('media.detect')).candidates[0];
  const {taskId}=await r.request('media.start',{candidateId,filename:'Lesson'});
  const status=()=>r.request('media.status',{taskId});
  assert.equal((await status()).filename,null);
  r.api.downloads.search=async()=>[{id:999,filename:'/wrong/other.mp4'}];
  const unknown=await status();
  assert.equal(unknown.state,'unknown');assert.equal(unknown.filename,undefined);
  for(const filename of ['/private/downloads/Lesson (1).mp4','C:\\Downloads\\Lesson (1).mp4']){
    r.api.downloads.search=async({id})=>[{id:999,filename:'/wrong/other.mp4'},
      {id,filename,state:'complete',exists:true,bytesReceived:200,totalBytes:200}];
    const receipt=await status();
    assert.equal(receipt.filename,'Lesson (1).mp4');
    assert.equal(receipt.state,'complete');
  }
});
test('status keeps the original receipt shape for a download without a requested filename',async()=>{
  const r=rig(),{id:candidateId}=(await r.request('media.detect')).candidates[0];
  const {taskId}=await r.request('media.start',{candidateId});
  r.api.downloads.search=async({id})=>[{id,filename:'/private/downloads/clip.mp4',
    state:'complete',exists:true,bytesReceived:200,totalBytes:200}];
  const receipt=await r.request('media.status',{taskId});
  assert.equal(receipt.state,'complete');
  assert.equal(receipt.filePresent,true);
  assert.equal(Object.hasOwn(receipt,'filename'),false);
});
test('format defaults to original and persists across new Hosts without touching downloads',async()=>{
  const preferences=new Map(),first=rig({preferences});
  assert.deepEqual(await first.request('media.format.get'),{output:'original'});
  await assert.rejects(first.request('media.format.set',{output:'mkv'}),{code:'E_SCHEMA'});
  assert.deepEqual(await first.request('media.format.set',{output:'mp4'}),{output:'mp4'});
  const next=rig({preferences,pageUrl:'https://another.example/'});
  assert.deepEqual(await next.request('media.format.get'),{output:'mp4'});
  next.refuse();
  await assert.rejects(next.request('media.format.set',{output:'original'}),{code:'E_MEDIA_TRUST'});
  assert.deepEqual(await first.request('media.format.get'),{output:'mp4'});
  assert.equal(first.calls+next.calls,0);
});
test('explicit stop requests Chrome cancel and can never auto-restart',async()=>{
  const r=rig();const result=await r.request('media.detect');
  const receipt=await r.request('media.start',{candidateId:result.candidates[0].id});
  const stopped=await r.request('media.stop',{taskId:receipt.taskId});
  assert.equal(stopped.state,'cancel_requested');
  assert.deepEqual(r.cancelled,[100]);
  assert.equal(r.calls,1);
  await assert.rejects(r.request('media.start',{candidateId:result.candidates[0].id}),error=>error.code==='E_MEDIA_STALE');
  r.state({state:'interrupted',error:'USER_CANCELED'});
  assert.equal((await r.request('media.status',{taskId:receipt.taskId})).state,'cancelled');
});
test('stop while native download ID is pending consumes the late result',async()=>{
  const r=rig();const d=await r.request('media.detect');
  let deliver,notify;
  const entered=new Promise(resolve=>{notify=resolve;});
  r.setDownload(()=>{notify();return new Promise(resolve=>{deliver=resolve;});});
  const starting=r.request('media.start',{candidateId:d.candidates[0].id});
  await entered;
  const stopped=await r.request('media.stop',{});
  assert.equal(stopped.state,'cancel_requested');
  deliver(77);
  await assert.rejects(starting,error=>error.code==='E_MEDIA_STOPPED');
  assert.deepEqual(r.cancelled,[77]);
});
test('a lost Chrome cancellation acknowledgement stays unknown while the file is still downloading',async()=>{
  const r=rig();
  const detected=await r.request('media.detect');
  const receipt=await r.request('media.start',{candidateId:detected.candidates[0].id});
  let stopCalls=0;
  r.api.downloads.cancel=async()=>{stopCalls++;throw Error('Chrome response lost');};
  assert.equal((await r.request('media.stop',{taskId:receipt.taskId})).state,'unknown');
  assert.equal((await r.request('media.status',{taskId:receipt.taskId})).state,'unknown');
  r.state({state:'interrupted',error:'USER_CANCELED'});
  assert.equal((await r.request('media.status',{taskId:receipt.taskId})).state,'cancelled');
  assert.equal(stopCalls,1);
});
test('Stop while waiting for admission blocks downloading before calling Chrome',async()=>{
  const r=rig();const d=await r.request('media.detect');
  let unblock,notify;
  const gate=new Promise(resolve=>{unblock=resolve;});
  const waiting=new Promise(resolve=>{notify=resolve;});
  const starting=r.request('media.start',{candidateId:d.candidates[0].id},{
    assertInstalled:async()=>{notify();await gate;}
  });
  await waiting;await r.request('media.stop',{});
  unblock();
  await assert.rejects(starting,error=>error.code==='E_MEDIA_STOPPED');
  assert.equal(r.calls,0);
});
test('navigation and revocation reject stale operations and clear downloads',async()=>{
  const r=rig();
  const d=await r.request('media.detect');
  r.navigate();
  await assert.rejects(r.request('media.start',{candidateId:d.candidates[0].id}),error=>error.code==='E_DOCUMENT_STALE');
  assert.equal(r.calls,0);
  const r2=rig();const second=await r2.request('media.detect');
  r2.refuse();
  await assert.rejects(r2.request('media.start',{candidateId:second.candidates[0].id}),/revoked/);
  assert.equal(r2.calls,0);
  const noGrant=rig({allowed:false});
  await assert.rejects(noGrant.request('media.detect'),error=>error.code==='E_MEDIA_PERMISSION');
});
test('cross-origin candidate is metadata-only and rejects any native download',async()=>{
  const r=rig({urls:['https://cdn.other.example/tiny.mp4']});
  const d=await r.request('media.detect');
  assert.equal(d.candidates[0].mode,'detected_only');
  await assert.rejects(r.request('media.start',{candidateId:d.candidates[0].id}),
    error=>error.code==='E_MEDIA_UNSUPPORTED');
  assert.equal(r.calls,0);
});
test('revoked source grant is checked again immediately before a direct save',async()=>{
  const r=rig(),d=await r.request('media.detect');
  r.api.permissions.contains=async()=>false;
  await assert.rejects(r.request('media.start',{candidateId:d.candidates[0].id}),error=>error.code==='E_MEDIA_PERMISSION');
  assert.equal(r.calls,0);
});
test('clear complete HLS VOD is downloadable; 403 degrades without a download',async()=>{
  const body=await fixture('media.m3u8');
  const r=rig({urls:['https://fixture.example/media.m3u8'],
    fetcher:async()=>new Response(body,{headers:{'content-type':'application/vnd.apple.mpegurl'}})});
  const d=await r.request('media.detect');
  assert.equal(d.candidates[0].mode,'ready');
  assert.equal(d.candidates[0].hls.kind,'media');
  assert.equal(d.candidates[0].hls.segments,1);
  assert.equal(r.calls,0,'detection does not save media');
  const missing=rig({urls:['https://fixture.example/expired.m3u8'],
    fetcher:async()=>new Response('Forbidden',{status:403})});
  const x=await missing.request('media.detect');
  assert.equal(x.candidates[0].note,'E_MEDIA_ACCESS_DENIED');
  assert.equal(x.candidates[0].mode,'detected_only');
  assert.equal(missing.calls,0);
});
const realTs=new Uint8Array(await readFile(join(dir,'h264-aac.ts')));
const ts=()=>realTs.slice();
const clearVod='#EXTM3U\n#EXTINF:2,\nsegment.ts\n#EXT-X-ENDLIST\n';
const streamRig=options=>rig({urls:['https://fixture.example/media.m3u8'],fetcher:async url=>
  new Response(url.endsWith('.m3u8')?clearVod:ts()),...options});
const until=async predicate=>{for(let i=0;i<200;i++){if(await predicate())return;await new Promise(resolve=>setTimeout(resolve,1));}assert.fail('expected task state was not reached');};
test('HLS defaults to an original TS Blob and only Chrome confirms completion',async()=>{
  const r=streamRig(),d=await r.request('media.detect');
  const receipt=await r.request('media.start',{candidateId:d.candidates[0].id,filename:'Lesson.mp4'});
  assert.equal(receipt.state,'segments');assert.equal(receipt.downloadId,undefined);
  await until(()=>r.calls===1);
  const options=r.submitted[0];assert.equal(options.filename,'Lesson.ts');assert.match(options.url,/^blob:/);
  assert.equal(options.conflictAction,'uniquify');
  const response=await fetch(options.url);assert.equal(response.headers.get('content-type'),'video/mp2t');
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()),ts());
  let status=await r.request('media.status',{taskId:receipt.taskId});
  assert.equal(status.state,'in_progress');assert.equal(status.playbackVerified,false);
  r.state({state:'complete',bytesReceived:ts().length,totalBytes:ts().length});
  status=await r.request('media.status',{taskId:receipt.taskId});
  assert.equal(status.state,'complete');assert.equal(status.stream.segments,1);
  await assert.rejects(fetch(options.url),'terminal status releases the object URL');
});
test('a TS candidate can explicitly request a genuine MP4 while direct files stay original',async()=>{
  const r=streamRig(),d=await r.request('media.detect');
  assert.equal(d.candidates[0].hls.originalTs,true);
  const receipt=await r.request('media.start',{candidateId:d.candidates[0].id,output:'mp4',filename:'Lesson.ts'});
  await until(()=>r.calls===1);
  const {filename,url}=r.submitted[0];assert.equal(filename,'Lesson.mp4');
  const bytes=new Uint8Array(await (await fetch(url)).arrayBuffer());
  assert.equal(new TextDecoder().decode(bytes.subarray(4,8)),'ftyp');
  r.state({state:'complete',bytesReceived:bytes.length,totalBytes:bytes.length});
  assert.equal((await r.request('media.status',{taskId:receipt.taskId})).stream.format,'mp4');
  const direct=rig({urls:['https://fixture.example/video.webm'],fetcher:()=>assert.fail('direct video must use the native download URL')});
  const {id:candidateId,mp4Block}=(await direct.request('media.detect')).candidates[0];
  assert.equal(mp4Block,'webm');
  await assert.rejects(direct.request('media.start',{candidateId,output:'mp4'}),{code:'E_MEDIA_UNSUPPORTED'});
  assert.equal(direct.calls,0);
  await direct.request('media.start',{candidateId});
  assert.deepEqual(direct.submitted,[{url:'https://fixture.example/video.webm',filename:'opendesk-video-1234.webm',saveAs:false,conflictAction:'uniquify'}]);
});
test('an incompatible declared TS audio codec blocks MP4 before any segments are read',async()=>{
  const master='#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=100000,CODECS="avc1.42001e,ac-3"\nmedia.m3u8\n#EXT-X-ENDLIST\n';
  const r=rig({urls:['https://fixture.example/master.m3u8'],fetcher:async url=>{
    assert.ok(url.endsWith('.m3u8'),'incompatible output must not read segments');
    return new Response(url.endsWith('master.m3u8')?master:clearVod);
  }});
  const {id:candidateId,hls}=(await r.request('media.detect')).candidates[0];
  const [{id:variantId,ready,mp4Block}]=hls.variants;
  assert.equal(ready,true);assert.equal(mp4Block,'codecs');
  await assert.rejects(r.request('media.start',{candidateId,variantId,output:'mp4'}),{code:'E_MEDIA_UNSUPPORTED'});
  assert.equal(r.calls,0);
});
test('a failed HLS segment interrupts without calling Chrome or retaining URL metadata in the UI receipt',async()=>{
  const r=streamRig({fetcher:async url=>new Response(url.endsWith('.m3u8')?clearVod:'expired',
    {status:url.endsWith('.m3u8')?200:403})});
  const request=(operation,payload={})=>r.request(operation,payload,{tool:batchTool});
  const d=await request('media.detect');
  assert.equal(d.url,doc().url);
  assert.equal(JSON.stringify(d.candidates).includes('https://fixture.example'),false);
  const receipt=await request('media.start',{candidateId:d.candidates[0].id});
  let status;await until(async()=>{status=await request('media.status',{taskId:receipt.taskId});return status.state==='interrupted';});
  assert.equal(status.error,'E_MEDIA_ACCESS_DENIED');assert.equal(r.calls,0);
  assert.equal(JSON.stringify(status).includes('https://fixture.example'),false);
});
test('a master session key cannot be bypassed by clear child playlists',async()=>{
  const master='#EXTM3U\n#EXT-X-SESSION-KEY:METHOD=SAMPLE-AES,KEYFORMAT="com.example",URI="key"\n#EXT-X-STREAM-INF:BANDWIDTH=100000,RESOLUTION=320x180\nmedia.m3u8\n';
  const r=rig({urls:['https://fixture.example/media.m3u8','https://fixture.example/master.m3u8'],
    fetcher:async url=>new Response(url.endsWith('master.m3u8')?master:clearVod)});
  const d=await r.request('media.detect');assert.equal(d.candidates.length,1);
  assert.equal(d.candidates[0].mode,'detected_only');
  await assert.rejects(r.request('media.start',{candidateId:d.candidates[0].id,variantId:d.candidates[0].hls.variants[0].id}),error=>error.code==='E_MEDIA_UNSUPPORTED');
});

test('only the exact declared HLS child disappears from resource results',async()=>{
  const origin='https://fixture.example';
  const master='#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=100000\nmedia.m3u8?quality=1\n';
  const r=rig({urls:['media.m3u8?quality=1','media.m3u8?quality=2','master.m3u8'].map(x=>origin+'/'+x),
    fetcher:async url=>new Response(url.endsWith('master.m3u8')?master:clearVod)});
  const {candidates}=await r.request('media.detect');
  assert.deepEqual(candidates.map(x=>[x.hls.kind,x.mode]),[['media','ready'],['master','ready']]);
  assert.equal(JSON.stringify(candidates).includes(origin),false);
});

test('fixed discovery keys do not merge players or leak source URLs to the UI',async()=>{
  const origin='https://fixture.example';
  const element=(path,video)=>({url:origin+'/'+path,source:'element',video});
  const r=rig({sources:[element('primary.mp4',0),element('alternative.webm',0),element('independent.mp4',1),
    {url:origin+'/primary.mp4',source:'resource'}]});
  const {candidates}=await r.request('media.detect');
  assert.equal(candidates.length,3);
  assert.ok(candidates[0].videoKey);
  assert.equal(candidates[0].videoKey,candidates[1].videoKey);
  assert.notEqual(candidates[0].videoKey,candidates[2].videoKey);
  assert.equal(JSON.stringify(candidates).includes(origin),false);
});
test('unknown native HLS save remains unknown after Stop and blocks replay across invalidation',async()=>{
  const r=streamRig(),d=await r.request('media.detect');
  r.setDownload(async()=>{throw Error('native disconnected');});
  const receipt=await r.request('media.start',{candidateId:d.candidates[0].id,filename:'Lesson'});
  await until(async()=>(await r.request('media.status',{taskId:receipt.taskId})).state==='unknown');
  assert.equal((await r.request('media.stop',{taskId:receipt.taskId})).state,'unknown');
  r.host.invalidate();
  await assert.rejects(r.request('media.detect'),error=>error.code==='E_OUTCOME_UNKNOWN');
});
test('HLS Stop consumes a late native ID and keeps its Blob until Chrome confirms termination',async()=>{
  const r=streamRig(),d=await r.request('media.detect');
  let deliver,notify,url;
  const entered=new Promise(resolve=>{notify=resolve;});
  r.setDownload(options=>{url=options.url;notify();return new Promise(resolve=>{deliver=resolve;});});
  const receipt=await r.request('media.start',{candidateId:d.candidates[0].id});
  await entered;await r.request('media.stop',{taskId:receipt.taskId});
  assert.equal((await fetch(url)).ok,true);
  deliver(77);await until(()=>r.cancelled.includes(77));
  r.state({state:'interrupted',error:'USER_CANCELED'});
  assert.equal((await r.request('media.status',{taskId:receipt.taskId})).state,'cancelled');
  await assert.rejects(fetch(url));
});
test('revocation during a segment aborts before a Blob or native save can be produced',async()=>{
  let notify,release;
  const entered=new Promise(resolve=>{notify=resolve;});
  const gate=new Promise(resolve=>{release=resolve;});
  const r=streamRig({fetcher:async url=>{
    if(url.endsWith('.m3u8'))return new Response(clearVod);
    notify();await gate;return new Response(ts());
  }});
  const d=await r.request('media.detect');await r.request('media.start',{candidateId:d.candidates[0].id});
  await entered;r.refuse();r.host.invalidate();release();
  await new Promise(resolve=>setImmediate(resolve));assert.equal(r.calls,0);
});
test('native terminal event releases a Blob after the UI document is invalidated',async()=>{
  const r=streamRig();const listeners=new Set();
  r.api.downloads.onChanged={addListener:fn=>listeners.add(fn),removeListener:fn=>listeners.delete(fn)};
  const d=await r.request('media.detect');await r.request('media.start',{candidateId:d.candidates[0].id});
  await until(()=>r.calls===1);const url=r.submitted[0].url;
  r.host.invalidate();await until(()=>r.cancelled.length===1);
  for(const fn of listeners)fn({id:100,state:{current:'interrupted'}});
  await assert.rejects(fetch(url));assert.equal(listeners.size,0);
});
test('a Stop for another task cannot invalidate a valid candidate',async()=>{
  const r=rig(),d=await r.request('media.detect');
  await assert.rejects(r.request('media.stop',{taskId:'another-task'}),error=>error.code==='E_MEDIA_TASK');
  await r.request('media.start',{candidateId:d.candidates[0].id});assert.equal(r.calls,1);
});
test('parallel HLS segment authority checks serialize the real target revalidation contract',async()=>{
  const playlist='#EXTM3U\n#EXT-X-MAP:URI="init.mp4"\n'+[0,1,2].map(i=>'#EXTINF:2,\nsegment'+i+'.ts\n').join('')+'#EXT-X-ENDLIST\n';
  const box=type=>{const b=new Uint8Array(8);b[3]=8;b.set(new TextEncoder().encode(type),4);return b;};
  const r=streamRig({fetcher:async url=>new Response(url.endsWith('.m3u8')?playlist:new Blob(url.endsWith('init.mp4')?[box('ftyp'),box('moov')]:[box('moof'),box('mdat')]))});
  let sequence=0;
  r.currentPageTarget.revalidate=async()=>{
    const ticket=++sequence;await new Promise(resolve=>setImmediate(resolve));
    if(ticket!==sequence)throw Object.assign(Error('concurrent observation superseded'),{code:'E_DOCUMENT_STALE'});
  };
  const d=await r.request('media.detect');
  const receipt=await r.request('media.start',{candidateId:d.candidates[0].id});
  let status;await until(async()=>{status=await r.request('media.status',{taskId:receipt.taskId});return r.calls===1||status.state==='interrupted';});
  assert.equal(r.calls,1,JSON.stringify(status));
  r.state({state:'complete',bytesReceived:ts().length*3});
  assert.equal((await r.request('media.status',{taskId:receipt.taskId})).stream.segments,3);
});
test('HLS master returns rendition resolution and audio declarations, but no video file',async()=>{
  const master=await fixture('master.m3u8'),media=await fixture('media.m3u8');
  const r=rig({urls:['https://fixture.example/master.m3u8'],
    fetcher:async url=>new Response(url.endsWith('master.m3u8')?master:media)});
  const d=await r.request('media.detect');
  const info=d.candidates[0].hls;
  assert.equal(d.candidates[0].mode,'detected_only');
  assert.equal(info.variants.length,2);
  assert.equal(info.variants[0].resolution,'160x90');
  assert.equal(info.variants[1].segments,1);
  assert.equal(info.audio[0].name,'Original');
  assert.equal(info.encryption,'unknown');
});
test('only opaque candidate ID is accepted; requests cannot supply arbitrary source URLs',async()=>{
  const r=rig();await r.request('media.detect');
  await assert.rejects(r.request('media.start',{url:'https://fixture.example/other.mp4'}),
    error=>error.code==='E_SCHEMA');
  await assert.rejects(r.request('media.detect',{tabId:88}),
    error=>error.code==='E_SCHEMA');
  assert.equal(r.calls,0);
});

test('Stop, navigation, installation revocation and source permission withdrawal during packaging prevent every native save',async()=>{
 for(const action of ['stop','navigate','revoke','permission']){
  const r=streamRig(),d=await r.request('media.detect');
  const receipt=await r.request('media.start',{candidateId:d.candidates[0].id,output:'mp4'});
  await until(async()=>(await r.request('media.status',{taskId:receipt.taskId})).state==='remuxing');
  if(action==='stop')await r.request('media.stop',{taskId:receipt.taskId});
  else if(action==='navigate'){r.navigate();r.host.invalidate();}
  else if(action==='revoke'){r.refuse();r.host.invalidate();}
  else r.api.permissions.contains=async()=>false;
  await new Promise(resolve=>setTimeout(resolve,20));
  assert.equal(r.calls,0,action+' must fence Blob/native save');
  if(action==='stop')assert.equal((await r.request('media.status',{taskId:receipt.taskId})).state,'cancelled');
 }
});

test('navigation keeps read-only access to the original receipt without repeating an uncertain stop',async()=>{
  const r=rig();
  const candidateId=(await r.request('media.detect')).candidates[0].id;
  const receipt=await r.request('media.start',{candidateId});
  let stopCalls=0;
  r.api.downloads.cancel=async()=>{stopCalls++;throw Error('Chrome response lost');};
  assert.equal((await r.request('media.stop',{taskId:receipt.taskId})).state,'unknown');
  r.navigate();r.host.invalidate({pageChanged:true});r.host.invalidate({pageChanged:true});
  assert.equal((await r.request('media.status',{candidateId})).state,'unknown');
  r.state({state:'complete',exists:true,bytesReceived:200});
  const result=await r.request('media.status',{taskId:receipt.taskId});
  assert.equal(result.state,'complete');
  assert.equal(result.stream,null);
  assert.equal(stopCalls,1);
  assert.equal(r.calls,1);
  r.host.invalidate();
  await assert.rejects(r.request('media.status',{taskId:receipt.taskId}),{code:'E_MEDIA_TASK'});
});
