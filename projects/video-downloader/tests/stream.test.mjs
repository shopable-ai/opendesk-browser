import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseHlsPlaylist} from '../trusted/hls.js';
import {publicMediaUrl,readMediaBytes,readHls,downloadHlsVod,STREAM_LIMITS} from '../trusted/stream.js';
const source='https://media.example/vod/list.m3u8';
const authorize=async()=>{};
const ts=value=>{const data=new Uint8Array(188*3).fill(value);for(let i=0;i<data.length;i+=188){data[i]=0x47;data[i+1]=0;data[i+3]=0x10;}return data;};
const manifest=(count=3,extra='')=>'#EXTM3U\n'+extra+Array.from({length:count},(_,i)=>'#EXTINF:2.0,\n'+i+'.ts\n').join('')+'#EXT-X-ENDLIST\n';
const parsed=(count=3,extra='')=>parseHlsPlaylist(manifest(count,extra));
const coded=code=>error=>error.code===code;
test('parser preserves complete VOD beyond former 200 segment truncation',()=>{
  const p=parsed(201);assert.equal(p.segmentList.length,201);assert.equal(p.duration,402);assert.equal(p.truncated,false);
  assert.throws(()=>parsed(2049),/E_HLS_SEGMENTS/);
  assert.throws(()=>parseHlsPlaylist('#EXTM3U\n0.ts\n#EXT-X-ENDLIST'),/E_HLS_INVALID/);
});
test('URL transport rejects private literals, local names, credentials, ports and abnormal paths',()=>{
  for(const value of ['http://127.0.0.1/a','https://[::1]/a','http://2130706433/a','http://0x7f000001/a',
    'http://192.168.1.1/a','http://server.local/a','file:///a','data:a','https://user:secret@media.example/a',
    'https://media.example:444/a','https://media.example/a%2fb','https://media.example/a#fragment',
    'https://media.example./a','https://media.example/a\\b'])assert.throws(()=>publicMediaUrl(value),/E_MEDIA_/);
  assert.equal(publicMediaUrl('../seg.ts',source),'https://media.example/seg.ts');
});
test('real ordered assembly with bounded concurrent requests and every segment SHA',async()=>{
  let running=0,peak=0;const completions=[],progress=[];
  const p=parsed(3,'#EXT-X-MAP:URI="init.mp4"\n');
  const box=(type,payload=new Uint8Array())=>{const b=new Uint8Array(8+payload.length);new DataView(b.buffer).setUint32(0,b.length);b.set(new TextEncoder().encode(type),4);b.set(payload,8);return b;};
  const segments=[0,1,2].map(i=>new Blob([box('moof'),box('mdat',ts(i))]));
  const result=await downloadHlsVod(source,p,{authorize,fetcher:async url=>{
    if(url.endsWith('init.mp4'))return new Response(new Blob([box('ftyp'),box('moov')]));
    running++;peak=Math.max(peak,running);const i=Number(new URL(url).pathname.match(/(\d+)\.ts/)[1]);
    await new Promise(resolve=>setTimeout(resolve,(3-i)*5));running--;completions.push(i);
    return new Response(segments[i],{headers:{'content-type':'video/mp4','content-length':String(segments[i].size)}});
  },onProgress:p=>progress.push(p)});
  assert.equal(peak,3);assert.deepEqual(completions,[2,1,0]);assert.equal(result.format,'mp4');
  assert.equal(result.bytes.length,16+(188*3+16)*3);assert.equal(result.duration,6);assert.equal(result.segments,3);
  assert.deepEqual(result.integrity.map(x=>x.index),[0,1,2]);
  result.integrity.forEach(x=>{assert.match(x.sha256,/^[a-f0-9]{64}$/);assert.equal(x.status,200);assert.equal(x.bytes,x.contentLength);});
  assert.equal(result.bytes[16+580+16+2],1);assert.equal(result.bytes[16+1160+16+2],2);
  assert.equal(progress.at(-1).phase,'assembling');assert.equal(result.playbackVerified,false);
});
test('403/expired, HTML, partial, truncated and invalid TS responses cannot be saved',async()=>{
  const cases=[
    [()=>new Response('unauthorized',{status:401}),'E_MEDIA_ACCESS_DENIED'],
    [()=>new Response('forbidden',{status:403}),'E_MEDIA_ACCESS_DENIED'],
    [()=>new Response('missing',{status:404}),'E_MEDIA_HTTP'],
    [()=>new Response('<html>',{headers:{'content-type':'text/html'}}),'E_MEDIA_CONTENT'],
    [()=>new Response(ts(1),{status:206}),'E_MEDIA_HTTP'],
    [()=>new Response(ts(1),{headers:{'content-length':'999'}}),'E_MEDIA_TRUNCATED'],
    [()=>new Response(new Uint8Array([1,2,3])),'E_MEDIA_TS'],
    [()=>({...new Response(ts(1)),status:200,redirected:true}),'E_MEDIA_HTTP']
  ];
  for(const [fetcher,code] of cases)await assert.rejects(downloadHlsVod(source,parsed(1),{authorize,fetcher}),coded(code));
});
test('reject missing authority, cross-origin denial, segment and total byte budgets',async()=>{
  await assert.rejects(readMediaBytes(source),coded('E_MEDIA_PERMISSION'));
  await assert.rejects(readMediaBytes(source,{authorize:async()=>{throw Object.assign(Error(),{code:'E_MEDIA_PERMISSION'});}}),coded('E_MEDIA_PERMISSION'));
  await assert.rejects(downloadHlsVod(source,parsed(),{authorize,fetcher:async()=>new Response(ts(1)),limits:{totalBytes:1000}}),coded('E_MEDIA_TOTAL_SIZE'));
  await assert.rejects(downloadHlsVod(source,parsed(1),{authorize,fetcher:async()=>new Response(ts(1)),limits:{segmentBytes:100}}),coded('E_MEDIA_SIZE'));
  await assert.rejects(downloadHlsVod(source,parsed(),{authorize,limits:{concurrency:4}}),coded('E_MEDIA_LIMIT'));
});
test('encrypted, discontinuous, byte-range and live playlists fail closed before fetching',async()=>{
  for(const extra of ['#EXT-X-KEY:METHOD=AES-128,URI="key"\n','#EXT-X-KEY:METHOD=SAMPLE-AES,KEYFORMAT="com.example"\n',
    '#EXT-X-DISCONTINUITY\n','#EXT-X-BYTERANGE:100@0\n','#EXT-X-GAP\n']){
    await assert.rejects(downloadHlsVod(source,parsed(1,extra),{authorize,fetcher:()=>assert.fail('no fetch')}),coded('E_HLS_UNSUPPORTED'));
  }
  const live=parsed();live.vod=false;
  await assert.rejects(downloadHlsVod(source,live,{authorize}),coded('E_HLS_UNSUPPORTED'));
});
test('Stop aborts a pending body and ignores any late chunk',async()=>{
  const controller=new AbortController();let notify,deliver,cancelled=false;
  const ready=new Promise(resolve=>{notify=resolve;});
  const job=downloadHlsVod(source,parsed(1),{signal:controller.signal,authorize,fetcher:async()=>({
    status:200,headers:new Headers(),body:{getReader:()=>({read:()=>{notify();return new Promise(resolve=>{deliver=resolve;});},
      cancel:async()=>{cancelled=true;},releaseLock:()=>{}})}
  })});
  await ready;controller.abort();await assert.rejects(job,coded('E_MEDIA_STOPPED'));
  deliver({done:false,value:ts(1)});assert.equal(cancelled,true);
});
test('segment timeout stops the pipeline; failure never triggers automatic retries',async()=>{
  let calls=0;
  await assert.rejects(downloadHlsVod(source,parsed(1),{authorize,limits:{timeoutMs:10},fetcher:async()=>{
    calls++;return {status:200,headers:new Headers(),body:{getReader:()=>({read:()=>new Promise(()=>{}),cancel:async()=>{},releaseLock:()=>{}})}};
  }}),coded('E_MEDIA_TIMEOUT'));
  assert.equal(calls,1);
});
test('revoke after response aborts before consuming body and never leaks native URL errors',async()=>{
  let calls=0;
  await assert.rejects(readMediaBytes(source,{authorize:async()=>{if(++calls>1)throw Object.assign(Error('secret?sig=abc'),{code:'E_MEDIA_PERMISSION'});},
    fetcher:async()=>new Response(ts(1))}),error=>error.code==='E_MEDIA_PERMISSION'&&!error.message.includes('sig'));
  await assert.rejects(readHls(source,{authorize,fetcher:async()=>{throw Error('https://media.example/?secret');}}),
    error=>error.code==='E_MEDIA_NETWORK'&&!error.message.includes('secret'));
});
test('fMP4 init and media are validated as boxes and retain true mp4 extension',async()=>{
  const box=type=>{const b=new Uint8Array(8);b[3]=8;b.set(new TextEncoder().encode(type),4);return b;};
  const p=parsed(1,'#EXT-X-MAP:URI="init.mp4"\n');
  const result=await downloadHlsVod(source,p,{authorize,fetcher:async url=>new Response(new Blob(
    url.endsWith('init.mp4')?[box('ftyp'),box('moov')]:[box('moof'),box('mdat')]))});
  assert.equal(result.format,'mp4');assert.equal(result.bytes.length,32);
  assert.equal(result.playbackVerified,false,'box structure is not decode evidence');
});

const rangeManifest='#EXTM3U\n#EXT-X-MAP:URI="one.mp4",BYTERANGE="16@0"\n'+
  '#EXTINF:2,\n#EXT-X-BYTERANGE:16@20\none.mp4\n'+
  '#EXTINF:2,\n#EXT-X-BYTERANGE:16\n./one.mp4\n#EXT-X-ENDLIST\n';
const rangeBox=type=>Uint8Array.of(0,0,0,8,...new TextEncoder().encode(type));
const rangeSource=Uint8Array.of(...rangeBox('ftyp'),...rangeBox('moov'),9,9,9,9,
  ...rangeBox('moof'),...rangeBox('mdat'),...rangeBox('moof'),...rangeBox('mdat'));
function rangeResponse(first,last,body=rangeSource.slice(first,last+1),headers={}){
  return new Response(body,{status:206,headers:{'content-range':'bytes '+first+'-'+last+'/'+rangeSource.length,
    'content-type':'video/mp4',...headers}});
}
test('single-resource fMP4 reads only the requested ranges and joins them in playlist order',async()=>{
  const calls=[];
  const playlist=await readHls(source,{authorize,fetcher:async()=>new Response(rangeManifest)});
  const result=await downloadHlsVod(source,playlist,{authorize,fetcher:async(url,options)=>{
    assert.equal(url,'https://media.example/vod/one.mp4');
    assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
    const range=new Headers(options.headers).get('range');calls.push(range);
    const match=/^bytes=(\d+)-(\d+)$/.exec(range);assert.ok(match);
    return rangeResponse(Number(match[1]),Number(match[2]));
  }});
  assert.deepEqual(calls,['bytes=0-15','bytes=20-35','bytes=36-51']);
  assert.deepEqual(result.bytes,Uint8Array.of(...rangeSource.subarray(0,16),...rangeSource.subarray(20)));
  assert.deepEqual(result.integrity.map(row=>row.status),[206,206]);
});

test('fMP4 range playlists fail closed for ambiguous offsets or a changing initialization segment',async()=>{
  for(const input of [
    rangeManifest.replace('16@20','16'),
    rangeManifest.replace('./one.mp4','./other.mp4'),
    rangeManifest.replace('16@20','0@20'),
    rangeManifest.replace('16@20','16@9007199254740990'),
    rangeManifest.replace('16@20\n','16@20\n#EXT-X-BYTERANGE:16@36\n'),
    rangeManifest.replace('#EXT-X-ENDLIST','#EXT-X-BYTERANGE:16@52\n#EXT-X-ENDLIST')
  ])await assert.rejects(readHls(source,{authorize,fetcher:async()=>new Response(input)}),coded('E_HLS_INVALID'));
  const changed=rangeManifest.replace('#EXT-X-BYTERANGE:16\n','#EXT-X-MAP:URI="one.mp4",BYTERANGE="16@4"\n#EXT-X-BYTERANGE:16\n');
  await assert.rejects(downloadHlsVod(source,parseHlsPlaylist(changed,source),{
    authorize,fetcher:()=>assert.fail('a changing init must not fetch')
  }),coded('E_HLS_UNSUPPORTED'));
});

test('fMP4 range responses reject ignored ranges, wrong bounds, encoded bytes and truncated bodies',async()=>{
  const playlist=parseHlsPlaylist(rangeManifest,source);
  const cases=[
    [()=>new Response(rangeSource),'E_MEDIA_HTTP'],
    [()=>rangeResponse(0,15,undefined,{'content-range':'bytes 1-16/52'}),'E_MEDIA_HTTP'],
    [()=>rangeResponse(0,15,undefined,{'content-range':'bytes 0-15/15'}),'E_MEDIA_HTTP'],
    [()=>rangeResponse(0,15,undefined,{'content-encoding':'gzip'}),'E_MEDIA_HTTP'],
    [()=>rangeResponse(0,15,rangeSource.slice(0,15)),'E_MEDIA_TRUNCATED'],
    [()=>rangeResponse(0,15,rangeSource.slice(0,17)),'E_MEDIA_TRUNCATED'],
    [()=>new Response(null,{status:403}),'E_MEDIA_ACCESS_DENIED']
  ];
  for(const [response,code] of cases){
    let attempts=0;
    await assert.rejects(downloadHlsVod(source,playlist,{authorize,fetcher:async()=>{attempts++;return response();}}),coded(code));
    assert.equal(attempts,1,'no full-file retry or media segment request after a failed init');
  }
});

test('default TS output preserves media bytes in order without entering the MP4 step',async()=>{
  const segments=[ts(1),ts(2),ts(3)],phases=[];
  const result=await downloadHlsVod(source,parsed(),{authorize,fetcher:async url=>{
    const i=Number(new URL(url).pathname.match(/(\d+)\.ts$/)[1]);
    await new Promise(resolve=>setTimeout(resolve,(3-i)*3));
    return new Response(segments[i]);
  },onProgress:value=>phases.push(value.phase)});
  assert.equal(result.format,'ts');
  assert.deepEqual(result.bytes,new Uint8Array(segments.flatMap(bytes=>[...bytes])));
  assert.equal(phases.at(-1),'assembling');assert.ok(!phases.includes('remuxing'));
});

test('explicit MP4 packaging preserves the real TS source and respects Stop before save',async()=>{
 const bytes=new Uint8Array(await readFile(new URL('./fixtures/h264-he-aac.ts',import.meta.url)));
 const p={...parsed(1),codecs:'avc1.42c00d,mp4a.40.5'};
 const phases=[];const result=await downloadHlsVod(source,p,{authorize,output:'mp4',fetcher:async()=>new Response(bytes),onProgress:v=>phases.push(v.phase)});
 assert.equal(result.format,'mp4');assert.equal(result.mime,'video/mp4');assert.equal(new TextDecoder().decode(result.bytes.subarray(4,8)),'ftyp');assert.ok(phases.includes('remuxing'));
 const controller=new AbortController();
 await assert.rejects(downloadHlsVod(source,p,{authorize,output:'mp4',signal:controller.signal,fetcher:async()=>new Response(bytes),
 onProgress:v=>{if(v.phase==='remuxing')controller.abort();}}),coded('E_MEDIA_STOPPED'));
});
