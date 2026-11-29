// Pure, bounded HLS parser. URLs stay inside the trusted session, never the UI.
export const HLS_MAX_SEGMENTS=2048;
export function hlsAttributes(line){
  const out={},re=/([A-Z0-9-]+)=("(?:[^"\\]|\\.)*"|[^,]*)/g;
  for(const match of line.matchAll(re)){
    const raw=match[2];
    out[match[1]]=raw.startsWith('"')&&raw.endsWith('"')?raw.slice(1,-1):raw;
  }
  return out;
}
function parseByteRange(value,implicitOffset){
  const match=/^([0-9]{1,16})(?:@([0-9]{1,16}))?$/.exec(value);
  const length=Number(match?.[1]),offset=match?.[2]===undefined?implicitOffset:Number(match[2]);
  if(!Number.isSafeInteger(length)||length<=0||!Number.isSafeInteger(offset)||offset<0||
     !Number.isSafeInteger(offset+length))throw Error('E_HLS_INVALID');
  return {length,offset};
}
function sameResource(a,b,base){
  if(a===b)return true;
  if(!base)return false;
  try{return new URL(a,base).href===new URL(b,base).href;}catch{return false;}
}
export function parseHlsPlaylist(input,base){
  if(typeof input!=='string'||input.length>262144)throw Error('E_HLS_SIZE');
  const lines=input.replace(/\r/g,'').split('\n').map(x=>x.trim()).filter(Boolean);
  if(lines[0]!=='#EXTM3U'||lines.length>10000)throw Error('E_HLS_INVALID');
  const variants=[],audio=[],segments=[],unsupported=[];
  let pending=null,encryption='clear',kind='media',container='ts',duration=null,init=null,ended=false;
  let initRange=null,pendingRange=null;
  for(const line of lines.slice(1)){
    if(line.startsWith('#EXT-X-STREAM-INF:')){kind='master';pending=hlsAttributes(line.slice(18));continue;}
    if(line.startsWith('#EXT-X-MEDIA:')){
      const attrs=hlsAttributes(line.slice(13));
      if(attrs.TYPE==='AUDIO'&&audio.length<16)audio.push({
        group:attrs['GROUP-ID']||'',language:attrs.LANGUAGE||'',name:attrs.NAME||'',
        external:typeof attrs.URI==='string',uri:attrs.URI||null,default:attrs.DEFAULT==='YES'
      });
      continue;
    }
    if(line.startsWith('#EXT-X-SESSION-KEY:')||line.startsWith('#EXT-X-KEY:')){
      const key=hlsAttributes(line.slice(line.indexOf(':')+1));
      if(key.METHOD&&key.METHOD!=='NONE'){
        const next=key.METHOD==='AES-128'&&!key.KEYFORMAT?'encrypted':'drm';
        if(encryption!=='drm')encryption=next;
      }
      continue;
    }
    if(line.startsWith('#EXTINF:')){
      duration=Number(line.slice(8).split(',')[0]);
      if(!Number.isFinite(duration)||duration<=0)throw Error('E_HLS_DURATION');
    }
    if(line==='#EXT-X-ENDLIST')ended=true;
    if(/^#EXT-X-BYTERANGE(?::|$)/.test(line)){
      if(!line.startsWith('#EXT-X-BYTERANGE:')||pendingRange!==null||ended)throw Error('E_HLS_INVALID');
      pendingRange=line.slice(17);continue;
    }
    if(/^#EXT-X-(?:DISCONTINUITY|GAP|SKIP|PART|I-FRAMES-ONLY|DEFINE)(?::|$)/.test(line))
      unsupported.push(line.split(':')[0]);
    if(line.startsWith('#EXT-X-MAP:')){
      const attrs=hlsAttributes(line.slice(11));
      const range=Object.hasOwn(attrs,'BYTERANGE')?parseByteRange(attrs.BYTERANGE):null;
      if(!attrs.URI||init&&(!sameResource(init,attrs.URI,base)||initRange?.length!==range?.length||
         initRange?.offset!==range?.offset)||range&&!init&&segments.length)unsupported.push('#EXT-X-MAP');
      container='fmp4';init=attrs.URI||null;initRange=range;
    }
    if(line.startsWith('#'))continue;
    if(pending){
      if(pendingRange!==null)throw Error('E_HLS_INVALID');
      if(variants.length>=16)throw Error('E_HLS_VARIANTS');
      variants.push({uri:line,resolution:pending.RESOLUTION||null,
        bandwidth:Number(pending.BANDWIDTH)||null,audioGroup:pending.AUDIO||null,
        codecs:pending.CODECS||null});
      pending=null;continue;
    }
    if(kind==='media'){
      if(ended||duration===null)throw Error('E_HLS_INVALID');
      if(segments.length>=HLS_MAX_SEGMENTS)throw Error('E_HLS_SEGMENTS');
      const segment={uri:line,duration,index:segments.length};
      if(pendingRange!==null){
        const previous=segments.at(-1);
        const prior=previous?.range&&sameResource(previous.uri,line,base)?previous.range:null;
        segment.range=parseByteRange(pendingRange,prior?prior.offset+prior.length:undefined);
        if(!init)unsupported.push('#EXT-X-BYTERANGE');
        pendingRange=null;
      }
      segments.push(segment);duration=null;
    }
  }
  if(variants.length)kind='master';
  // The master does not prove whether each referenced media playlist is encrypted.
  if(kind==='master'&&encryption==='clear')encryption='unknown';
  const vod=lines.includes('#EXT-X-ENDLIST');
  if(pending||duration!==null||pendingRange!==null)throw Error('E_HLS_INVALID');
  return {kind,encryption,container,segments:segments.length,segmentList:segments,init,initRange,
    duration:segments.reduce((sum,row)=>sum+row.duration,0),variants,audio,vod,
    unsupported:[...new Set(unsupported)],truncated:false};
}
