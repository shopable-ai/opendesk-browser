import {domToMarkdown,CLIP_MAX_BYTES} from '../../../examples/shared/markdown/convert.js';

const TURN='[data-testid^="conversation-turn-"],[data-testid="conversation-turn"],[data-talvt-turn-state]';
const ROLE='[data-message-author-role],[data-message-role],[data-conversation-role],'+
  '[data-turn="assistant"],[data-turn="user"],[data-content-search-unit-key$=":assistant"],[data-content-search-unit-key$=":user"]';
const MARKER=TURN+','+ROLE;
const HIDDEN='[hidden],[inert],[aria-hidden="true"],[data-state="inactive"],[data-branch-active="false"],.sr-only';
const IGNORE=HIDDEN+',script,style,template,nav,aside,form,'+
  'textarea,input,select,button,dialog,[role="button"],[role="toolbar"],[role="textbox"],'+
  '[contenteditable]:not([contenteditable="false"]),[data-message-actions],.turn-action-controls,[data-chatgpt-composer],'+
  '[data-message-attribution],[data-conversation-inline-beacon-slot],[data-conversation-inline-beacon],'+
  '[data-conversation-ads-supplement]';
const STREAMING='[data-is-streaming="true"],[data-streaming="true"],[data-state="streaming"],.result-streaming,'+
  'li[data-message-role="assistant"]:not([data-message-complete]),'+
  '[data-message-complete="false"],[aria-busy="true"],[data-talvt-turn-state]:not([data-talvt-turn-state="complete"])';
const STOP='[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="停止生成"]';
const encoder=new TextEncoder();
const isChatGPT=source=>['https://chatgpt.com','https://chat.openai.com'].includes(new URL(source).origin);
const transcript='ol[data-conversation-transcript]';
const transcriptRow=transcript+' > li[data-message-role]';
const overLimit=()=>new Error('对话超过 150,000 字节，请缩小范围；内容未截断');

function hidden(node,control=false){
  if(node.matches(control?HIDDEN:IGNORE))return true;
  const style=node.ownerDocument.defaultView.getComputedStyle(node);
  return style.display==='none'||style.visibility==='hidden'||style.contentVisibility==='hidden'||style.opacity==='0';
}
function visible(node,control=false){
  for(let el=node;el;el=el.parentElement)if(hidden(el,control))return false;
  return true;
}
function roleOf(node){
  const roles=new Set(['data-message-author-role','data-message-role','data-conversation-role','data-turn']
    .map(key=>node.getAttribute(key)).filter(value=>value==='user'||value==='assistant'));
  const key=node.getAttribute('data-content-search-unit-key');
  const role=key?.match(/:(user|assistant)$/)?.[1];
  if(role)roles.add(role);
  return roles.size===1?[...roles][0]:null;
}

// Identify messages by DOM ownership and stable message keys, never by text.
// A turn can wrap several messages. A search unit can contain an empty role
// marker next to the actual answer, so keep its content siblings together.
function branch(doc){
  const roots=[...doc.querySelectorAll('main,[role="main"]')].filter(node=>visible(node)&&!node.parentElement.closest('main,[role="main"]'));
  if(roots.length>1)throw Error('无法确认当前对话分支，请关闭其他对话视图后重试');
  const root=roots[0]||doc.body;
  const nodes=[...root.querySelectorAll(MARKER)].filter(node=>visible(node));
  const wrappers=new Set();
  for(const node of nodes){
    const parent=node.parentElement.closest(MARKER);
    if(parent&&root.contains(parent))wrappers.add(parent);
  }
  const rows=[];
  for(const node of nodes){
    if(wrappers.has(node))continue;
    const unit=node.closest('[data-content-search-unit-key]');
    const body=node.hasAttribute('data-conversation-role')&&unit?unit:node;
    const turn=node.closest(TURN);
    const role=roleOf(node);
    const containerRole=turn&&roleOf(turn);
    const searchRole=unit&&roleOf(unit);
    const parentRole=roleOf(node.parentElement.closest(ROLE)||node);
    const conflict=[containerRole,searchRole,parentRole].some(value=>value&&value!==role);
    const id=node.closest('[data-message-id]')?.getAttribute('data-message-id')||
      unit?.getAttribute('data-content-search-unit-key')||'';
    rows.push({body,role:conflict?null:role,id,turn,number:turn?.dataset.testid?.match(/^conversation-turn-(\d+)$/)?.[1]});
  }
  const timeline=root.closest('[data-app-action-timeline-scroll]')||root.querySelector('[data-app-action-timeline-scroll]');
  const offEnd=timeline&&timeline.scrollHeight-timeline.scrollTop-timeline.clientHeight>4;
  const streaming=[...root.querySelectorAll(STREAMING)].some(node=>visible(node))||
    [...doc.querySelectorAll(STOP)].some(button=>visible(button,true));
  return {rows,streaming,virtual:Boolean(timeline),offEnd:Boolean(offEnd)};
}

// Remove controls and CSS-hidden descendants while styles on the originals
// are still available. Never mutate the page or read composer field values.
function copyMessageContent(body){
  const copy=body.ownerDocument.createElement('div');
  let nodes=0;
  function appendChildren(from,to){
    for(const child of from.childNodes){
      if(++nodes>9000)throw Error('消息结构超过剪藏处理上限，请缩小范围');
      if(child.nodeType===1&&hidden(child))continue;
      // The shared converter preserves BRs but normalizes whitespace in rich text.
      if(child.nodeType===3&&child.data.includes('\n')&&!from.closest('pre,code')&&
         ['pre','pre-wrap','pre-line','break-spaces'].includes(from.ownerDocument.defaultView.getComputedStyle(from).whiteSpace)){
        const lines=child.data.split('\n');
        nodes+=2*(lines.length-1);
        if(nodes>9000)throw Error('消息结构超过剪藏处理上限，请缩小范围');
        to.append(lines[0]);
        for(let i=1;i<lines.length;i++)to.append(from.ownerDocument.createElement('br'),lines[i]);
        continue;
      }
      // ChatGPT uses a list for the transcript itself. Keep actual lists
      // within a reply, including the start number of a partial selection.
      const layout=child.nodeType===1&&child.matches(transcript+','+transcriptRow);
      const next=layout?body.ownerDocument.createElement('div'):child.cloneNode(false);
      to.append(next);
      if(child.nodeType===1)appendChildren(child,next);
    }
  }
  appendChildren(body,copy);
  // The guest UI renders the language beside the copy control, outside PRE.
  for(const code of copy.querySelectorAll('pre > code[data-code-language]')){
    const language=code.dataset.codeLanguage.trim();
    if(!/^[a-z0-9#+-]{1,30}$/i.test(language))continue;
    if(!code.dataset.language)code.dataset.language=language;
    const label=code.parentElement.previousElementSibling;
    if(label?.previousElementSibling?.matches('[data-message-content-controls]')&&
       label.textContent.trim().toLowerCase()===language.toLowerCase())label.remove();
  }
  for(const controls of copy.querySelectorAll('[data-message-content-controls]'))controls.remove();
  return copy;
}

export function articleOrSelectionMarkdown(root,source){
  const guestTranscript=isChatGPT(source)&&root.querySelector?.(transcriptRow);
  return domToMarkdown(guestTranscript?copyMessageContent(root):root,source);
}

function messageText({body,role},source){
  const copy=copyMessageContent(body);
  if(!copy.textContent.trim()&&!copy.querySelector('img'))return '';
  // ChatGPT renders typed text, including literal Markdown, in a pre-wrap div.
  // The article converter normally collapses its whitespace and escapes it.
  if(role==='user'&&!copy.querySelector('pre,code,a,ol,ul,blockquote,table,img')){
    for(const br of copy.querySelectorAll('br'))br.replaceWith('\n');
    for(const block of copy.querySelectorAll('div,p'))if(block.nextSibling)block.append('\n');
    return copy.textContent.replace(/\r\n?/g,'\n').replace(/^\s*\n|\n\s*$/g,'');
  }
  return domToMarkdown(copy,source).trimEnd();
}

function groupMessages(rows,latest){
  const groups=[],seen=new Map();
  let group=null,previous=null,gap=false;
  function missing(){group=null;gap=true;}
  for(const row of rows){
    if(row.number&&!previous&&Number(row.number)>1)gap=true;
    if(previous?.number&&row.number&&row.turn!==previous.turn&&Number(row.number)>Number(previous.number)+1)missing();
    previous=row;
    if(!row.role){missing();continue;}
    const key=row.id||row.body;
    const duplicate=seen.get(key);
    if(duplicate){
      if(duplicate.role!==row.role||duplicate.body.textContent!==row.body.textContent)
        throw Error('同一消息出现不同版本，无法确认当前分支，请重新提取');
      continue;
    }
    seen.set(key,row);
    const user=row.role==='user';
    if(!group||(user&&group.answered)){
      group={messages:[],hasUser:user,answered:false};
      groups.push(group);
    }
    group.messages.push(row);
    if(!user)group.answered=true;
  }
  if(latest&&(!group?.hasUser||!group.answered))
    throw Error('无法确认最近一轮问答，请等待末次回复或加载缺失消息后重试');
  return {groups:latest?[group]:groups,gap};
}

function renderMessages({rows,streaming},source,latest){
  const {groups,gap}=groupMessages(rows,latest);
  const blocks=[];
  let rounds=0,messages=0,used=0;
  for(const entry of groups){
    if(blocks.length)blocks.push('------');
    if(entry.hasUser)rounds++;
    else blocks.push('**前文缺失的回复**');
    for(const row of entry.messages){
      const text=messageText(row,source);
      if(!text&&streaming&&row.role==='assistant')throw Error('回复仍在生成，请等待回复后重新提取');
      if(!text)throw Error('对话存在空白或未加载的消息，无法确认问答，请加载后重新提取');
      used+=encoder.encode(text).length;
      if(used>CLIP_MAX_BYTES)throw overLimit();
      blocks.push(row.role==='user'?text.split('\n').map(line=>line?'> '+line:'>').join('\n'):text);
      messages++;
    }
  }
  if(!messages)throw Error('没有找到可识别的 ChatGPT 消息，请打开对话后重试');
  return {blocks,rounds,messages,gap:gap||groups.some(entry=>!entry.hasUser||!entry.answered)};
}

export function captureConversation(doc,source,scope){
  if(!isChatGPT(source))
    throw Error('对话剪藏目前仅支持 ChatGPT，请打开 ChatGPT 对话页面');
  const start=branch(doc),latest=scope==='latest';
  if(latest&&start.streaming)throw Error('回复仍在生成，暂时无法确认最近一轮，请结束后重试');
  if(latest&&start.offEnd)throw Error('无法确认最近一轮，请滚动到对话末尾并等待加载');
  const {blocks,rounds,messages,gap}=renderMessages(start,source,latest);
  const warnings=[];
  if(start.streaming)warnings.push('回复仍在生成，内容可能不完整');
  if(gap)warnings.push('存在缺失或未配对的消息，请核对上下文');
  if(start.virtual)warnings.push('历史消息可能尚未加载');
  const warning=warnings.join('；');
  const notice=warning?'**提示** '+warning+'\n\n':'';
  const markdown=notice+blocks.join('\n\n')+'\n';
  if(encoder.encode(markdown).length>CLIP_MAX_BYTES)throw overLimit();
  // The grant/installation check in page.js yields to the page. ChatGPT can
  // replace a branch without navigating or changing the conversation URL.
  function isCurrent(){
    const now=branch(doc);
    if(start.streaming!==now.streaming||start.offEnd!==now.offEnd||start.rows.length!==now.rows.length)return false;
    const sameBranch=now.rows.every(({body,id,role,number},i)=>{
      const old=start.rows[i];
      return body===old.body&&id===old.id&&role===old.role&&number===old.number;
    });
    // CSS can switch between two versions in the same message container.
    if(!sameBranch)return false;
    const current=renderMessages(now,source,latest).blocks;
    return current.length===blocks.length&&current.every((text,index)=>text===blocks[index]);
  }
  return {markdown,summary:{scope,rounds,messages,warning},isCurrent};
}
