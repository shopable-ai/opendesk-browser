(function(){
'use strict';
const {root,request}=globalThis.OpenDeskTool;
const q=id=>root.querySelector('#'+id);
const input=q('clip-source'),display=q('clip-preview'),state=q('clip-status');
const includeSource=q('clip-include-source'),sourceStyle=q('clip-meta'),formatSettings=q('clip-format-settings');
const sourceOptionsKey='markdownSource';
const markdownByteLimit=160000;
const exceedsMarkdownLimit=value=>new TextEncoder().encode(value).length>markdownByteLimit;
const listBoundary='<!-- -->';
if(formatSettings){
 const closeOutside=event=>{if(formatSettings.open&&!formatSettings.contains(event.target))formatSettings.open=false;};
 root.addEventListener('pointerdown',closeOutside);
 root.addEventListener('focusin',closeOutside);
 formatSettings.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!formatSettings.open)return;
  event.preventDefault();event.stopPropagation();formatSettings.open=false;
  formatSettings.querySelector('summary').focus();
 });
}
const modes=Array.from(root.querySelectorAll('[data-clip-mode]'));
const selectionButton=q('clip-selection'),quote=q('clip-quote'),linkButton=q('clip-make-link');
const returnButton=q('clip-link-output');
const isSelection=value=>value==='selection'||value==='quote';
const tabFor=value=>value==='region'||isSelection(value)?'fragment':value;
const activeTab=()=>modes.find(button=>button.dataset.clipMode===tabFor(mode));
const conversationSummary=q('clip-conversation-summary');
const help=q('clip-context-help');
if(help){
 const home=q('clip-home');
 const hasHeaderHelp=()=>home.dataset.headerHelp==='true';
 root.addEventListener('opendesk-tool-navigation',({detail})=>{
  if(detail?.action!=='header'||detail.actionId!=='help'||
     (detail.page!==undefined&&detail.page!=='home')||home.hidden||!hasHeaderHelp()||saving)return;
  help.open=!help.open;
  if(help.open)help.querySelector('.clip-help-panel').focus();
 });
 root.addEventListener('pointerdown',event=>{
  if(help.open&&!help.contains(event.target))help.open=false;
 });
 root.addEventListener('focusin',event=>{
  if(help.open&&!help.contains(event.target))help.open=false;
 });
 root.addEventListener('keydown',event=>{
  if(event.key!=='Escape'||!help.open)return;
  event.preventDefault();event.stopPropagation();help.open=false;
  const target=hasHeaderHelp()?(activeTab()||returnButton):help.querySelector('summary');
  target?.focus();
 });
}
const initialTab=modes.find(button=>button.getAttribute('aria-pressed')==='true')?.dataset.clipMode||'fragment';
let fragmentMode='region',mode=initialTab==='fragment'?'region':initialTab,returnMode=mode;
let version=0,draftRevision=0,pageEpoch=0,pageKey='',pageInfo=null;
let modeIntent=0,preferenceWrite=null,storedMode=null,preferenceUnknown=false;
let sourceLoading=true,sourceEdited=false,sourceWriting=false,sourceQueued=null,sourceUnknown=false;
let results=Object.create(null),drafts=Object.create(null),record=null,markdown='',exportBusy=false,extracting=false,saving=false;
let activePickId=null,previousRegionPickId=null,detachedRegionDraft=false;
const newPickId=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,15);
const regionFinished='点选完成，已保留追加的内容';
function stopRegionPick(){
 const pickId=activePickId;activePickId=null;
 previousRegionPickId=null;
 if(pickId)void request('clip.region.cancel',{pickId}).catch(()=>{});
}
const emptyHints=Object.freeze({
 conversation:'提取的 ChatGPT 对话会显示在这里',
 article:'点击「提取当前文章」',
 selection:'请先在网页选中文字',
 quote:'请先在网页选中文字',
 link:'当前网页链接',region:'选中的网页内容会显示在这里'
});
const actions=Object.freeze({conversation:'提取当前对话',article:'提取当前文章',fragment:'点选网页区域'});
const helpHints=Object.freeze({
 conversation:'在 ChatGPT 中向上滚动，等需要的消息加载后，点击「提取当前对话」。切换到 Markdown 可编辑。',
 article:'在要剪藏的网页点击「提取当前文章」，将文章正文转换为 Markdown。',
 link:'网页链接由标题和地址组成。点击「返回剪藏」可回到原草稿。',
 fragment:'首次点正文完成点选；已有草稿时会替换。点左侧「＋ 追加」连续剪藏，再点正文追加最后一段并完成。网页内用 ←/→ 切换区域，↑/↓ 调整范围，Shift+Enter 追加，Enter 完成。Esc 保留已追加内容。也可直接提取网页上选中的文字，按需开启引用格式。网页右键菜单也能保存选中内容。'
});
const say=(value,error=false)=>{state.textContent=String(value);state.dataset.error=String(error);};
const setExportBusy=busy=>{exportBusy=busy;updateExportButtons();};
const notes=globalThis.OpenDeskClipNotes?.create?.({
 root,request,sdk:globalThis.OpenDeskSDK.browser,onStatus:say,
 renderMarkdown:renderPreview,onSaveBusy:onSaveBusyChange
});
const escapeLabel=s=>String(s||'').replace(/[\u0000-\u001f\u007f]+/g,' ').replace(/\s+/g,' ').trim().replace(/[\[\]\\]/g,'\\$&')||'网页链接';
const clean=s=>String(s||'').replace(/[\u0000-\u001f]/g,' ').slice(0,900);
const safeSource=value=>{
 if(typeof value!=='string'||/[\u0000-\u001f\u007f]/.test(value))return '';
 try{
  const url=new URL(value);
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password)return '';
  url.hash='';
  for(const key of [...url.searchParams.keys()]){
   if(/^(?:access[_-]?token|id[_-]?token|token|auth(?:orization)?|jwt|api[_-]?key|session(?:[_-]?id)?|secret|password|credential|oauth[_-]?code)$/i.test(key))
    url.searchParams.delete(key);
  }
  return url.href.replace(/[()]/g,ch=>ch==='('?'%28':'%29');
 }catch{return '';}
};
const cite=r=>'来源：['+escapeLabel(r.title)+']('+r.source+')';
const previewNode=(tag,content)=>{const n=document.createElement(tag);if(content!==undefined)n.textContent=content;return n;};
function previewUrl(value,image=false){
 try{
  const url=new URL(value);
  if(url.username||url.password||/[\u0000-\u001f\u007f]/.test(value)||
     !(['http:','https:'].includes(url.protocol)||(!image&&['mailto:','tel:'].includes(url.protocol))))return null;
  return url.href;
 }catch{return null;}
}
function previewInline(text,parent){
 const tokens=/(\\[\\*_[\]\x60<>]|!?\[[^\]\n]{0,160}\]\([^\)\n]{1,2048}\)|\x60[^\x60\n]*\x60|\*\*[^*\n]+\*\*|__[^_\n]+__|~~[^~\n]+~~|\*[^*\n]+\*|_[^_\n]+_)/g;
 let last=0,match;
 while((match=tokens.exec(text))){
  if(match.index>last)parent.append(previewNode('span',text.slice(last,match.index)));
  const token=match[0];
  if(token.startsWith('\\'))parent.append(previewNode('span',token.slice(1)));
  else if(token.startsWith('[')||token.startsWith('![')){
   const link=token.match(/^(!?)\[([^\]]*)\]\(([^)]+)\)$/);
   const href=link&&previewUrl(link[3],link[1]==='!');
   if(!href)parent.append(previewNode('span',token));
   else if(link[1]==='!')parent.append(previewNode('span','图片：'+(link[2]||href)));
   else{
    const anchor=previewNode('a',link[2]||href);
    anchor.href=href;anchor.target='_blank';anchor.rel='noopener noreferrer';
    parent.append(anchor);
   }
  }else if(token.charCodeAt(0)===96)parent.append(previewNode('code',token.slice(1,-1)));
  else if(token.startsWith('**')||token.startsWith('__'))parent.append(previewNode('strong',token.slice(2,-2)));
  else if(token.startsWith('~~'))parent.append(previewNode('del',token.slice(2,-2)));
  else parent.append(previewNode('em',token.slice(1,-1)));
  last=tokens.lastIndex;
 }
 if(last<text.length)parent.append(previewNode('span',text.slice(last)));
}
function renderPreview(content,target=display){
 const lines=content.replace(/\r\n?/g,'\n').split('\n'),out=document.createDocumentFragment();
 let paragraph=[],code=null,codeFence='',lists=[],quote=null,tableBody=null;
 const flush=()=>{if(paragraph.length){const p=previewNode('p');previewInline(paragraph.join(' '),p);out.append(p);paragraph=[];}};
 const end=()=>{flush();lists=[];quote=null;tableBody=null;};
 const cells=line=>line.replace(/^\||\|$/g,'').split(/(?<!\\)\|/).map(x=>x.trim().replace(/\\\|/g,'|'));
 const row=(tag,line,parent)=>{const tr=previewNode('tr');for(const value of cells(line).slice(0,24)){
  const td=previewNode(tag);previewInline(value,td);tr.append(td);
 }parent.append(tr);};
 for(let i=0;i<lines.length;i++){
  const line=lines[i],fence=line.match(/^\s*(\x60{3,}|~{3,})([a-z0-9#+-]*)\s*$/i);
  if(code!==null){
   if(fence&&fence[1][0]===codeFence[0]&&fence[1].length>=codeFence.length){
    const pre=previewNode('pre');pre.append(previewNode('code',code.join('\n')));out.append(pre);code=null;codeFence='';
   }else code.push(line);
   continue;
  }
  if(fence){end();code=[];codeFence=fence[1];continue;}
  if(i===0&&line==='---'){
   const closing=lines.indexOf('---',1);
   if(closing>0){out.append(previewNode('pre',lines.slice(0,closing+1).join('\n')));i=closing;continue;}
  }
  if(!line.trim()||line===listBoundary){end();continue;}
  if(line.includes('|')&&/^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i+1]||'')){
   end();const table=previewNode('table'),head=previewNode('thead');row('th',line,head);
   tableBody=previewNode('tbody');table.append(head,tableBody);out.append(table);i++;continue;
  }
  if(tableBody&&line.includes('|')){row('td',line,tableBody);continue;}
  tableBody=null;
  const heading=line.match(/^(#{1,6})\s+(.+)$/);
  if(heading){end();const h=previewNode('h'+heading[1].length);previewInline(heading[2],h);out.append(h);continue;}
  if(/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line)){end();out.append(previewNode('hr'));continue;}
  const quoted=line.match(/^>\s?(.*)$/);
  if(quoted){flush();lists=[];if(!quote){quote=previewNode('blockquote');out.append(quote);}
   if(quoted[1]){const p=previewNode('p');previewInline(quoted[1],p);quote.append(p);}continue;
  }
  quote=null;
  const item=line.match(/^(\s*)([-+*]|\d+\.)\s+(.+)$/);
  if(item){
   const type=item[2].endsWith('.')?'ol':'ul';
   flush();
   const indent=item[1].replace(/\t/g,'    ').length;
   while(lists.length&&lists.at(-1).indent>indent)lists.pop();
   if(lists.at(-1)?.indent===indent&&lists.at(-1).type!==type)lists.pop();
   if(!lists.length||lists.at(-1).indent<indent){
    const node=previewNode(type);
    if(type==='ol')node.setAttribute('start',String(parseInt(item[2],10)));
    const parent=lists.at(-1)?.last;
    (parent||out).append(node);lists.push({indent,type,node,last:null});
   }
   const li=previewNode('li');previewInline(item[3],li);
   lists.at(-1).node.append(li);lists.at(-1).last=li;continue;
  }
  lists=[];paragraph.push(line.trim());
 }
 if(code!==null){const pre=previewNode('pre');pre.append(previewNode('code',code.join('\n')));out.append(pre);}
 flush();target.replaceChildren(out);
}
function updateExportButtons(){
 q('clip-copy').disabled=!markdown.trim()||sourceLoading||exportBusy||saving||extracting;
  q('clip-download').disabled=!markdown.trim()||sourceLoading||exportBusy||saving||extracting;
  input.readOnly=!record||saving||(extracting&&mode!=='region');
 includeSource.disabled=sourceStyle.disabled=saving||exportBusy;
 if(saving&&formatSettings)formatSettings.open=false;
}
function conversationFeedback({rounds,messages,warning}){
 const count=rounds?rounds+' 轮，共 ':'';
 return '已提取 '+count+messages+' 条消息'+(warning?'。'+warning:'');
}
function updateFetchButton(){
 const button=q('clip-fetch');
 const isRegion=mode==='region';
 const textSelected=isSelection(mode);
 const tab=tabFor(mode);
 const linkOnly=mode==='link';
 selectionButton.hidden=tab!=='fragment';
 selectionButton.disabled=saving||extracting;
 selectionButton.className=textSelected?'primary':'clip-outline';
 selectionButton.textContent=isRegion&&results.selection?'查看选文草稿':'提取选中文字';
 q('clip-quote-option').hidden=!textSelected||!record;
 quote.disabled=saving||extracting;
 linkButton.disabled=saving;
 returnButton.disabled=saving;
 const isConversation=mode==='conversation';
 const summary=isConversation&&record?.conversation;
 q('clip-conversation-hint').hidden=!isConversation;
 conversationSummary.hidden=!summary;
 conversationSummary.textContent=summary?conversationFeedback(summary):'';
 button.hidden=linkOnly;
 button.className=textSelected?'clip-outline clip-fetch':'primary clip-fetch';
 let label=actions[tab]||'';
 if(textSelected&&results.region)label='查看区域草稿';
 if(isRegion&&results.region)label='重新选择区域';
 if(isRegion&&extracting)label=previousRegionPickId?'完成点选':'取消点选';
 if(isConversation&&extracting)label='取消提取';
 button.textContent=label;button.setAttribute('aria-label',label);
 button.disabled=saving||(extracting&&!isRegion&&!isConversation);
 const regionInstructions=q('clip-region-instructions');
 regionInstructions.hidden=!isRegion;
 q('clip-region-keys').hidden=!isRegion||!extracting;
 if(isRegion){
  q('clip-region-action-hint').textContent=previousRegionPickId
   ?'点正文追加并完成，点「＋ 追加」继续，Esc 保留。'
   :results.region?'点正文替换草稿，点「＋ 追加」可连续剪藏。':'点正文完成点选，点「＋ 追加」可连续剪藏。';
  button.setAttribute('aria-describedby','clip-region-instructions');
 }
 else if(isConversation)button.setAttribute('aria-describedby','clip-conversation-hint');
 else button.removeAttribute('aria-describedby');
 for(const item of modes){
  item.setAttribute('aria-pressed',String(item.dataset.clipMode===tab));
  item.disabled=saving;
 }
 q('clip-source-options').hidden=linkOnly;
 linkButton.hidden=linkOnly;
 if(!linkOnly&&document.activeElement===returnButton)activeTab()?.focus();
 returnButton.hidden=!linkOnly;
 if(linkOnly&&formatSettings)formatSettings.open=false;
 const hint=q('clip-selection-hint');
 if(hint)hint.textContent=helpHints[tab];
}
function onSaveBusyChange(busy){
 saving=Boolean(busy);updateFetchButton();updateExportButtons();
}
function cacheFor(target){
 if(results[target])return results[target];
 if(target==='quote'&&results.selection)return results.quote=results.selection;
 if(target==='selection'&&results.quote)return results.selection=results.quote;
 if(target==='link'){
  const base=results.article||results.selection||results.quote||results.conversation||(!detachedRegionDraft&&results.region);
  if(base)return results.link={...base,markdown:'['+escapeLabel(base.title)+']('+base.source+')\n',
    mode:'clip.link'};
 }
 return null;
}
function metaParts(raw,format,target=mode){
  if(target==='link'||!raw)return {head:'',tail:''};
  if(format==='footer')return {head:'',tail:'\n'+cite(raw)+'\n'};
  if(format==='yaml')return {head:'---\n'+Object.entries({title:clean(raw.title),source:clean(raw.source),
   site:clean(raw.site),captured_at:clean(raw.capturedAt)})
   .map(([key,value])=>key+': '+JSON.stringify(value)).join('\n')+'\n---\n\n',tail:''};
  return {head:'',tail:''};
 }
 const sourceFormat=()=>includeSource.checked?sourceStyle.value:'none';
 function composeMarkdown(raw,format=sourceFormat(),target=mode){
  if(!raw)return '';
  const content=target==='quote'
   ?raw.markdown.trim().split('\n').map(line=>line?'> '+line:'>').join('\n')+'\n'
   :raw.markdown;
  const {head,tail}=metaParts(raw,format,target);
  return head+content+tail;
 }
 function joinMarkdown(a,b){
  if(!a)return b;
  if(!b)return a;
  // A blank line can keep two independently captured lists in one CommonMark list.
  const startsList=/^(?:[ \t]*\r?\n)* {0,3}(?:\d{1,9}[.)]|[-+*])[ \t]+\S/.test(b);
  const trailing=(a.match(/\n*$/)||[''])[0].length;
  const leading=(b.match(/^\n*/)||[''])[0].length;
  if(startsList)return a+'\n'.repeat(Math.max(0,2-trailing))+listBoundary+'\n\n'+b;
  return a+'\n'.repeat(Math.max(0,2-trailing-leading))+b;
 }
 function draftMarkdown(raw){
  if(!raw)return '';
  const draft=drafts[mode],format=sourceFormat();
  if(!draft)return composeMarkdown(raw,format);
  if(draft.format!==format){
   const old=metaParts(raw,draft.format),next=metaParts(raw,format);
   // Only replace the exact generated wrapper; user-edited metadata is content.
   if(!draft.customMeta&&(!old.head||draft.text.startsWith(old.head))&&(!old.tail||draft.text.endsWith(old.tail))){
    const body=draft.text.slice(old.head.length,old.tail?draft.text.length-old.tail.length:undefined);
    draft.text=next.head+body+next.tail;
   }else draft.customMeta=true;
   draft.format=format;
  }
  return draft.text;
 }
 function syncOutput(){
  if(markdown.trim()){if(!display.hidden)renderPreview(markdown);}
  else{
   const hint=previewNode('p',emptyHints[mode]);hint.className='clip-empty-hint';
   display.replaceChildren(hint);
  }
  notes?.setClip(record&&markdown.trim()&&!extracting&&!sourceLoading?{body:markdown,title:record.title,source:record.source}:null);
  updateExportButtons();updateFetchButton();
  const home=q('clip-home');if(home)home.dataset.clipState=extracting?'extracting':record?'ready':'empty';
 }
 function refresh(){
  record=cacheFor(mode);
  markdown=draftMarkdown(record);
  if(input.value!==markdown)input.value=markdown;
  input.placeholder=emptyHints[mode];
  q('clip-site').textContent=record?.site||pageInfo?.site||'当前网页';
  q('clip-title').textContent=record?.title||pageInfo?.title||'打开网页，提取文章或选中文字';
  syncOutput();
 }
 input.addEventListener('input',()=>{
  if(input.readOnly){input.value=markdown;return;}
  if(input.value===markdown)return;
  draftRevision++;markdown=input.value;
  const format=sourceFormat(),{head,tail}=metaParts(record,format);
  drafts[mode]={text:markdown,format,customMeta:(!head||markdown.startsWith(head))&&(!tail||markdown.endsWith(tail))?false:true};
  syncOutput();
 });
 function invalidate(text='网页已变化，请重新剪藏'){
 const region=detachedRegionDraft||(mode==='region'&&extracting)?results.region:null;
 const regionDraft=region?drafts.region:null;
 stopRegionPick();
 version++;pageEpoch++;pageKey='';pageInfo=null;results=Object.create(null);drafts=Object.create(null);
 detachedRegionDraft=Boolean(region);
 if(region)results.region=region;
 if(regionDraft)drafts.region=regionDraft;
 if(mode==='link')mode=returnMode;
 extracting=false;refresh();say(region?'网页已变化，已保留上一页的区域草稿':text);
}
async function rememberMode(next){
 if(preferenceWrite?.mode===next||(!preferenceWrite&&!preferenceUnknown&&storedMode===next))return;
 const write={mode:next};
 const status=q('clip-mode-status');
 const report=message=>{if(status){status.textContent=message;status.hidden=!message;}};
 const check=preferenceUnknown;
 preferenceWrite=write;
 try{
  if(check){
   const existing=await request('clipNotes.getPreference');
   if(preferenceWrite!==write)return;
   storedMode=existing?.mode??null;preferenceUnknown=false;
  }
  if(!check||storedMode!==next){
   const result=await request('clipNotes.setPreference',{mode:next});
   if(preferenceWrite!==write)return;
   if(result?.mode!==next)throw Object.assign(Error('偏好写入回执不完整'),{code:'E_OUTCOME_UNKNOWN'});
   storedMode=next;
  }
  report('');
 }catch(error){
  if(preferenceWrite!==write)return;
  storedMode=null;
  preferenceUnknown=preferenceUnknown||error?.code==='E_OUTCOME_UNKNOWN';
  report(preferenceUnknown?'剪藏范围保存结果未知；再次点选时会先核对。':'未能保存剪藏范围；可再点选当前范围重试。');
 }finally{if(preferenceWrite===write)preferenceWrite=null;}
}
function showMode(next){
 mode=next;
 if(tabFor(mode)==='fragment')fragmentMode=mode;
 if(isSelection(mode))quote.checked=mode==='quote';
 refresh();
 if(mode==='conversation'||isSelection(mode))return say('');
 if(mode==='link')return say(record?'已生成网页链接':'');
 say(record?'已恢复本页'+activeTab().textContent+' Markdown':'');
}
function selectMode(next,{remember=true}={}){
 if(saving||!Object.hasOwn(emptyHints,next))return;
 modeIntent++;
 if(remember)void rememberMode(next);
 if(next===mode)return;
 stopRegionPick();
 version++;extracting=false;showMode(next);
}
for(const button of modes){
 const tab=button.dataset.clipMode;
 button.title=button.textContent;
 button.addEventListener('click',()=>selectMode(tab==='fragment'?fragmentMode:tab));
}
quote.addEventListener('change',()=>{
 if(isSelection(mode)&&!extracting)selectMode(quote.checked?'quote':'selection');
});
linkButton.addEventListener('click',()=>{
 if(saving||mode==='link')return;
 returnMode=mode;
 selectMode('link',{remember:false});
 returnButton.focus();
 if(!record)return extract();
});
returnButton.addEventListener('click',()=>{
 if(saving||mode!=='link')return;
 selectMode(returnMode,{remember:false});
});
 async function restoreMode(){
  const ticket=version,intent=modeIntent;
  try{
   const result=await request('clipNotes.getPreference');
   if(ticket===version&&intent===modeIntent&&!saving&&Object.hasOwn(emptyHints,result?.mode)){
    storedMode=result.mode;
    showMode(result.mode==='link'?'region':result.mode);
   }
  }catch{/* Default to region picking in the fragment tab when preferences are unavailable. */}
 }
function showSourceError(message){
 q('clip-source-message').textContent=message;
 q('clip-source-status').hidden=!message;
}
async function restoreSourceOptions(){
 try{
  const {value}=await request('storage.get',{key:sourceOptionsKey});
  if(sourceEdited||typeof value?.enabled!=='boolean'||!['footer','yaml'].includes(value.format))return;
  includeSource.checked=value.enabled;sourceStyle.value=value.format;
 }catch{/* The default source format is available even without stored preferences. */}
 finally{if(!sourceEdited){sourceLoading=false;refresh();}}
}
async function rememberSourceOptions(){
 sourceQueued={enabled:includeSource.checked,format:sourceStyle.value};
 if(sourceWriting)return;
 sourceWriting=true;
 try{
  while(sourceQueued){
   const value=sourceQueued;sourceQueued=null;
   if(sourceUnknown){
    const stored=(await request('storage.get',{key:sourceOptionsKey})).value;
    sourceUnknown=false;
    if(sourceQueued||(stored?.enabled===value.enabled&&stored.format===value.format))continue;
   }
   const result=await request('storage.set',{key:sourceOptionsKey,value});
   if(result?.saved!==true)throw Object.assign(Error('未确认设置已保存'),{code:'E_OUTCOME_UNKNOWN'});
  }
  showSourceError('');
 }catch(error){
  sourceQueued=null;
  sourceUnknown=sourceUnknown||error?.code==='E_OUTCOME_UNKNOWN';
  showSourceError(sourceUnknown?'设置保存结果未知。':'未能记住来源设置。');
 }finally{sourceWriting=false;}
}
function changeSourceOptions(){
 if(saving||exportBusy)return;
 sourceEdited=true;sourceLoading=false;
 refresh();
 return rememberSourceOptions();
}
includeSource.addEventListener('change',changeSourceOptions);
sourceStyle.addEventListener('change',changeSourceOptions);
q('clip-retry-source').addEventListener('click',rememberSourceOptions);
function cancelExtraction(){
 const message=mode==='region'?(previousRegionPickId?regionFinished:'已取消区域点选'):'已取消对话提取';
 version++;stopRegionPick();extracting=false;refresh();
 say(message);
}
root.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&!event.defaultPrevented&&!event.isComposing&&extracting&&(mode==='region'||mode==='conversation')){
  event.preventDefault();cancelExtraction();
 }
});
function captureFragment(next){
 if(saving)return;
 if(mode!==next){
  selectMode(next);
  // Return to a previous draft before allowing a new read to replace it.
  if(record)return;
 }
 return extract();
}
q('clip-fetch').addEventListener('click',()=>isSelection(mode)?captureFragment('region'):extract());
selectionButton.addEventListener('click',()=>{
 if(tabFor(mode)==='fragment'&&!extracting)return captureFragment(quote.checked?'quote':'selection');
});
async function extract(){
 if(saving)return;
 if(extracting&&(mode==='region'||mode==='conversation')){cancelExtraction();return;}
 const token=++version,selectedMode=mode;
 const region=selectedMode==='region';
 const conversation=selectedMode==='conversation';
 const operation=selectedMode==='quote'?'clip.selection':'clip.'+selectedMode;
 extracting=true;refresh();say(region?'正在点选网页区域':'正在读取授权网页…');
 try{
  do{
   const previousPickId=previousRegionPickId;
   const pickId=region?newPickId():null;
   activePickId=pickId;
   const result=await request(operation,region?{pickId,...(previousPickId?{previousPickId}:{})}:{});
   if(token!==version)return;
   activePickId=null;
   const source=safeSource(result?.source);
   if(typeof result?.markdown!=='string'||!result.markdown.trim()||!source||
      (result.mode&&result.mode!==operation))
    throw Error('剪藏结果无效');
   if(pageKey&&pageKey!==source)throw Error('网页已变化，请重新剪藏');
   if(conversation){
    const info=result.conversation;
    if(result.mode!==operation||info?.scope!=='all'||!Number.isSafeInteger(info.rounds)||info.rounds<0||
       !Number.isSafeInteger(info.messages)||info.messages<1||info.rounds>info.messages||typeof info.warning!=='string')
     throw Error('无法核对提取结果，请刷新 ChatGPT 页面后重试');
   }
   if(region&&exceedsMarkdownLimit(result.markdown))
    throw Error('所选区域超过单条摘录限制，请选择较小范围；内容未截断');
   const keepPicking=region&&result.append===true;
   const appendMode=keepPicking||Boolean(previousPickId);
   if(appendMode&&detachedRegionDraft)
    throw Error('已保留上一网页的草稿。要剪藏当前网页，请重新点选并点击正文替换。');
   const previous=appendMode?results.region:null;
   let raw={...result,source};
   let nextDraft=null;
   if(previous){
    const draft=drafts.region,format=sourceFormat();
    const {head,tail}=draft&&!draft.customMeta?metaParts(previous,format,'region'):{head:'',tail:''};
    const body=draft?draft.text.slice(head.length,tail?-tail.length:undefined):previous.markdown;
    raw={...previous,markdown:joinMarkdown(body,result.markdown),streaming:previous.streaming===true||result.streaming===true};
    if(draft)nextDraft={...draft,text:head+raw.markdown+tail};
   }
   if((region||conversation)&&exceedsMarkdownLimit(nextDraft?.text??composeMarkdown(raw)))
    throw Error((previous?'追加后':'完整 Markdown')+'超过 160,000 字节，已保留原内容，请缩小范围');
   pageKey=source;
   if(selectedMode==='link')raw.markdown='['+escapeLabel(raw.title)+']('+source+')\n';
   results[selectedMode]=raw;
   if(region)detachedRegionDraft=false;
   if(nextDraft)drafts[selectedMode]=nextDraft;else delete drafts[selectedMode];
   if(isSelection(selectedMode)){
    const companion=selectedMode==='selection'?'quote':'selection';
    if(!drafts[companion])results[companion]=raw;
   }
   previousRegionPickId=keepPicking?pickId:null;
   extracting=keepPicking;refresh();
   if(conversation)say('');
   else if(selectedMode==='link')say('已生成网页链接');
   else say(region
    ?(appendMode?(keepPicking?'已追加到草稿':'已追加最后一段，点选完成')+(raw.streaming?'（含生成中的内容）':''):
      result.streaming?'已提取正在生成的回答快照，内容可能未完整生成；可稍后重新选择':
      '已提取所选区域当前已加载的 Markdown（DOM 快照；虚拟化未加载内容不在其中）')
    :'已提取完整 Markdown，可保存到「我的摘录」、复制或下载');
  }while(previousRegionPickId);
 }catch(error){
  if(token!==version)return;
  const message=error?.message||'剪藏失败';
  const cancelled=region&&message==='已取消区域点选';
  const finished=cancelled&&previousRegionPickId;
  previousRegionPickId=null;
  activePickId=null;extracting=false;
  if(selectedMode==='link')mode=returnMode;
  refresh();
  say(finished?regionFinished:message,!cancelled);
 }
}
q('clip-show-source').addEventListener('click',()=>{
 input.hidden=false;display.hidden=true;
 q('clip-show-source').setAttribute('aria-pressed','true');
 q('clip-show-preview').setAttribute('aria-pressed','false');
});
q('clip-show-preview').addEventListener('click',()=>{
 input.hidden=true;display.hidden=false;
 if(markdown.trim())renderPreview(markdown);
 q('clip-show-source').setAttribute('aria-pressed','false');
 q('clip-show-preview').setAttribute('aria-pressed','true');
});
q('clip-copy').addEventListener('click',async()=>{
 if(sourceLoading||exportBusy||saving||extracting)return;
  if(!markdown.trim())return say('请先剪藏',true);
 if((mode==='region'||mode==='conversation')&&exceedsMarkdownLimit(markdown))return say('完整 Markdown 超过 160,000 字节，请缩减草稿后复制',true);
 const ticket=version,revision=draftRevision,content=markdown;
 const current=()=>ticket===version&&revision===draftRevision&&content===markdown;
 setExportBusy(true);
 try{const response=await globalThis.OpenDeskSDK.browser.clipboard.writeText(content);
  if(!current())return;
  if(response?.copied!==true)throw Error('复制未确认');
  if(!globalThis.OpenDeskTool?.ui?.notify?.({message:'已复制 Markdown',type:'success',position:'bottom-center'}))
   say('已复制 Markdown');
 }catch(error){
  if(!current())return;
  if(error?.code==='E_CANCELLED')say('已取消复制');
  else if(error?.code==='E_OUTCOME_UNKNOWN')say('复制结果未知，请检查系统剪贴板，勿重复操作',true);
  else{input.hidden=false;display.hidden=true;input.focus();input.select();
   q('clip-show-source').setAttribute('aria-pressed','true');
   q('clip-show-preview').setAttribute('aria-pressed','false');
   say('自动复制失败，请按 Ctrl/Cmd+C',true);}
 }finally{setExportBusy(false);}
});
q('clip-download').addEventListener('click',async()=>{
 if(sourceLoading||exportBusy||saving||extracting)return;
  if(!markdown.trim())return say('请先剪藏',true);
 if((mode==='region'||mode==='conversation')&&exceedsMarkdownLimit(markdown))return say('完整 Markdown 超过 160,000 字节，请缩减草稿后下载',true);
 const ticket=version,revision=draftRevision,content=markdown;
 setExportBusy(true);
 const filename=(clean(record?.title).replace(/[\/\\:*?"<>|]/g,'-').replace(/^\.+/,'').trim().slice(0,60)||'web-clip')+'.md';
 try{const done=await globalThis.OpenDeskSDK.browser.downloads.text({text:content,filename});
  if(ticket!==version||revision!==draftRevision||content!==markdown)return;
  if(done?.started!==true)throw Error('下载未确认');
  say('已请求下载，请在 Chrome 确认保存');
 }catch(e){
  if(ticket!==version||revision!==draftRevision||content!==markdown)return;
  if(e?.code==='E_CANCELLED')say('已取消下载');
  else if(e?.code==='E_OUTCOME_UNKNOWN')say('下载结果未知，请检查 Chrome 下载记录，勿重复操作',true);
  else say('下载失败：'+String(e.message||e),true);
 }finally{setExportBusy(false);}
});
async function readCurrentPage(){
 const ticket=pageEpoch;
 try{
  const info=await request('currentPage.info');
  if(ticket!==pageEpoch||info?.status!=='available')return;
  const source=safeSource(info.url);
  if(!source)return;
  if(pageKey&&pageKey!==source)invalidate('网页已变化，请重新剪藏');
  pageKey=source;
  let host;
  try{host=new URL(source).hostname;}catch{return;}
  pageInfo={site:host,title:clean(info.title||host)};
  refresh();
 }catch{/* An unavailable active website must not break local notes. */}
}
async function receiveRightClick(){
 // The Host validates the one-use launch document, origin and expiry.
 const ticket=version,revision=draftRevision,epoch=pageEpoch,intent=modeIntent;
 try{
  const launch=await globalThis.OpenDeskSDK.browser.launch.consume();
  if(ticket!==version||revision!==draftRevision||epoch!==pageEpoch||intent!==modeIntent)return;
  if(launch?.toolId!=='web-markdown-clipper'||launch.actionId!=='save-selection'||
     typeof launch.selection!=='string'||!launch.selection.trim()||
     !Number.isFinite(launch.expiresAt)||Date.now()>=launch.expiresAt)return;
  const source=safeSource(launch.source?.url);
  if(!source||(pageKey&&pageKey!==source))return;
  const host=new URL(source).hostname;
  pageKey=source;
  version++;modeIntent++;extracting=false;
   delete drafts.selection;
  const rich=typeof launch.selectionMarkdown==='string'&&launch.selectionMarkdown.trim();
  const raw={markdown:rich?launch.selectionMarkdown:launch.selection,title:host,site:host,source,
   capturedAt:new Date().toISOString(),mode:'clip.selection'};
  results.selection=raw;if(!drafts.quote)results.quote=raw;
  showMode('selection');
  say(rich?'已载入右键选区及格式，点击「保存摘录」即可保存。':
   '已载入右键文字（未取得格式，可尝试「提取选中文字」），点击「保存摘录」即可保存。');
 }catch{/* Ordinary opening has no trusted right-click launch ticket. */}
}
root.addEventListener('opendesk-page-changed',()=>{
 invalidate();if(notes)void readCurrentPage();
});
refresh();
 void restoreSourceOptions();
 void restoreMode();
 if(notes){void readCurrentPage();void receiveRightClick();}

})();
