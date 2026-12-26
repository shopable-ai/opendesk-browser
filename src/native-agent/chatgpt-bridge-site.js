// Fixed first-party bridge DOM adapter; no queue, storage, network or authority.
// Selectors and native editing still require same-candidate website acceptance.
const URL_ORIGIN = 'https://chatgpt.com';
const EDITOR = '#prompt-textarea,[data-testid="composer-input"],form [contenteditable="true"][role="textbox"],form textarea[data-testid]';
const USER = '[data-message-author-role="user"],[data-message-role="user"],[data-chatgpt-search-unit-key$=":user"]';
const ASSISTANT = '[data-message-author-role="assistant"],[data-message-role="assistant"],[data-content-search-unit-key$=":assistant"]';
const UUID_MESSAGE = '[data-chatgpt-search-message-ids]';
const ROLE_MARKERS = '[data-message-author-role],[data-message-role],[data-chatgpt-search-unit-key],[data-content-search-unit-key]';
const MESSAGE_BOUNDARY = '[data-message-author-role],[data-message-role],[data-chatgpt-search-unit-key$=":user"],[data-content-search-unit-key$=":assistant"],'+UUID_MESSAGE;
const EXCLUDED_CONTENT = 'blockquote,[data-opendesk-file-data]';
const STREAMING = '[data-is-streaming="true"],[aria-busy="true"],.result-streaming';
const SEND_LABEL = /^(send message|send prompt|send|发送消息|发送|送出)$/i;
const STOP_LABEL = /^(stop generating|stop generation|stop responding|stop|停止生成|停止回复|停止)$/i;
const RICH = 'img,video,canvas,iframe,[data-attachment-id],[data-file-id]';
const ATTACHMENTS = '[data-attachment-id],[data-file-id],[data-upload-id],[data-testid="file-thumbnail"],[data-testid*="attachment-preview"],[data-testid*="file-preview"],button[aria-label="Remove file"],button[aria-label="移除文件"]';

function visible(el, win) {
  if (!el?.isConnected || el.closest('[hidden],[inert],[aria-hidden="true"]')) return false;
  const style = win.getComputedStyle(el);
  return style.display !== 'none' && style.visibility !== 'hidden' &&
    (el.getClientRects().length > 0 || el.getBoundingClientRect().width > 0);
}
function displayedMessage(el, win) {
  // Project navigation keeps the previous conversation in a CSS-hidden tree.
  // Ignore that tree without excluding scrolled-out history in the live chat.
  if (el.closest?.('[hidden],[inert],[aria-hidden="true"]')) return false;
  for (let part=el;part;part=part.parentElement) {
    const style=win.getComputedStyle(part);
    if (style.display==='none'||style.visibility==='hidden'||style.visibility==='collapse') return false;
  }
  return true;
}
function role(button) {
  const testId = button.getAttribute('data-testid') || '';
  const label = (button.getAttribute('aria-label') || button.getAttribute('title') || '').trim();
  if (/^(stop-button|composer-stop-button)$/.test(testId) || STOP_LABEL.test(label)) return 'stop';
  if (/^(send-button|composer-send-button|composer-submit-button)$/.test(testId) || SEND_LABEL.test(label)) return 'send';
  return null;
}
function one(nodes) { return nodes.length === 1 ? nodes[0] : null; }
function noneditableContent(editor) {
  if (!editor.querySelector?.('[contenteditable="false"]')) return false;
  return [...editor.querySelectorAll('[contenteditable="false"]')].some(node => {
    // ChatGPT adds an empty, hidden URL icon to plain markdown text. Only
    // this observed decoration is ignorable; all other noneditable content
    // and any unexpected descendants remain a draft/attachment barrier.
    const icon = node.closest('span[data-inline-url-icon][aria-hidden="true"][contenteditable="false"]');
    return !icon || !editor.contains(icon) || icon.textContent !== '' ||
      [...icon.querySelectorAll('*')].some(child => !['span','svg','path'].includes(child.localName));
  });
}
function editorText(editor) {
  // Only the observed single placeholder paragraph is empty. Extra paragraphs
  // and line breaks are user drafts even when they contain no text nodes.
  const paragraph=editor?.childNodes?.length===1?editor.childNodes[0]:null;
  if(editor?.isContentEditable && editor.textContent==='' && paragraph?.nodeType===1 &&
    paragraph.tagName==='P' && paragraph.getAttribute('data-empty-paragraph')==='true' &&
    paragraph.hasAttribute('data-placeholder') && paragraph.childNodes.length<=1 &&
    [...paragraph.childNodes].every(node=>node.nodeType===1 && node.tagName==='BR'))return '';
  // The official markdown editor represents each source line as a paragraph.
  // innerText follows CSS paragraph spacing rather than the submitted text.
  // Read only this observed shape; preserve every source line and text byte.
  const lines=editor?.isContentEditable && editor.hasAttribute?.('data-composer-markdown')?
    [...editor.childNodes]:[];
  if(lines.length && lines.some(node=>node.textContent!=='') && lines.every(node=>
    node.nodeType===1 && node.tagName==='P' &&
    !node.querySelector('br:not(.ProseMirror-trailingBreak)')))
    return lines.map(node=>node.textContent).join('\n');
  return typeof editor?.value === 'string' ? editor.value :
    (editor?.innerText ?? editor?.textContent ?? '');
}
function routeFor(win) {
  if (win.location.origin !== URL_ORIGIN) return null;
  const provisional=win.location.pathname.match(/(?:^|\/)c\/local-chatgpt(?:%3a|:)([a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})\/?$/i);
  if(provisional)return 'pending/'+provisional[1].toLowerCase();
  const match = win.location.pathname.match(/(?:^|\/)c\/([a-z0-9-]{8,})(?:\/|$)/i);
  if(match)return 'c/' + match[1].toLowerCase();
  // Observation only. Task admission/delivery still requires a formal /c/
  // source in the original Host, trigger ledger and Authority.
  return /^(?:\/|\/g\/g-[^/]+(?:\/project)?\/?)$/.test(win.location.pathname)?
    'new:'+win.location.pathname+(win.location.search||''):null;
}
function messageText(root) {
  const content = root.querySelector('[data-testid="message-content"],[data-message-content],.whitespace-pre-wrap') || root;
  return content.innerText ?? content.textContent ?? '';
}
function officialUserId(node, doc) {
  const direct=node.getAttribute('data-message-id');
  const modern=node.getAttribute('data-chatgpt-search-message-ids');
  const ids=modern===null?[]:[...new Set(modern.trim().split(/\s+/))];
  const modernId=ids.length===1&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(ids[0])?ids[0]:null;
  if(direct!==null&&!/^[A-Za-z0-9._:-]{8,128}$/u.test(direct)||
    modern!==null&&!modernId||direct!==null&&modern!==null&&direct!==modernId)return null;
  const id=direct||modernId;
  if(!id)return null;
  const matches=[...doc.querySelectorAll('[data-message-id],[data-chatgpt-search-message-ids]')]
    .filter(part=>part.getAttribute('data-message-id')===id||
      (part.getAttribute('data-chatgpt-search-message-ids')||'').trim().split(/\s+/).includes(id));
  return matches.length===1&&matches[0]===node?id:null;
}
// Match the reader's UUID-only layout. A turn can contain both roles, so
// only the immediate parent's unique heading can identify this wrapper.
function rolelessAssistant(node, win) {
  const parent = node.parentElement;
  if (!parent || node.matches(ROLE_MARKERS) || parent.matches(ROLE_MARKERS) ||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(node.getAttribute('data-chatgpt-search-message-ids'))) return false;
  if ([...parent.children].filter(child=>child.matches(UUID_MESSAGE)).length !== 1) return false;
  const heading = one([...parent.querySelectorAll('[data-conversation-role]')]);
  return heading?.getAttribute('data-conversation-role') === 'assistant' &&
    !heading.closest(MESSAGE_BOUNDARY+','+EXCLUDED_CONTENT) && displayedMessage(heading,win);
}
function assistantCompleted(root) {
  if (!root) return false;
  // A completed turn can hydrate its body after the role heading. Do not
  // consume the original discovery witness while only that shell is present.
  if (root.cloneNode) {
    const body = root.cloneNode(true);
    for (const metadata of body.querySelectorAll('[data-conversation-role="assistant"],[data-assistant-message-actions],[data-testid="copy-turn-action-button"],[data-markdown-copy="exclude"]')) metadata.remove();
    if (!body.textContent.trim()) return false;
  }
  const turn = root.closest('[data-talvt-turn-state]') || root;
  if (turn.getAttribute('data-talvt-turn-state') === 'complete') return true;
  if (turn.getAttribute('data-talvt-turn-state') && turn.getAttribute('data-talvt-turn-state') !== 'complete') return false;
  return Boolean(root.querySelector('[data-testid="copy-turn-action-button"],[data-assistant-message-actions]') ||
    turn.querySelector('[data-testid="copy-turn-action-button"]'));
}
function streaming(root) {
  if (!root) return false;
  const turn = root.closest('[data-talvt-turn-state]') || root;
  return (turn.hasAttribute('data-talvt-turn-state') && turn.getAttribute('data-talvt-turn-state') !== 'complete') ||
    Boolean(root.closest(STREAMING) || root.querySelector(STREAMING));
}
export function createChatGPTBridgeSite({doc = document, win = window} = {}) {
  function inspect() {
    const route = routeFor(win);
    if (!route || win !== win.top) return {ok:false,reason:'只支持已打开的 ChatGPT 对话'};
    const candidates = [...new Set([...doc.querySelectorAll(EDITOR)].filter(el =>
      (el.isContentEditable || typeof el.value === 'string') && visible(el,win) &&
      !el.closest('[data-opendesk-ui-owner]')))];
    const editor = one(candidates);
    if (!editor) return {ok:false,route,reason:'原生输入框不存在或不唯一'};
    const form = editor.closest('form');
    if (!form || !form.isConnected) return {ok:false,route,reason:'原生输入表单无法确认'};
    const nativeButtons = [...form.querySelectorAll('button')].filter(el => visible(el,win) && !el.closest('[data-opendesk-ui-owner]'));
    const stopButtons = nativeButtons.filter(el => role(el)==='stop');
    const sendButtons = nativeButtons.filter(el => role(el)==='send');
    if (stopButtons.length > 1 || sendButtons.length > 1) return {ok:false,route,reason:'原生发送按钮存在歧义'};
    const stopButton = one(stopButtons), sendButton = one(sendButtons);
    const users = [...doc.querySelectorAll(USER)].filter(el=>!el.parentElement?.closest(USER)&&displayedMessage(el,win));
    const assistants = [...doc.querySelectorAll(ASSISTANT+','+UUID_MESSAGE)].filter(el=>
      !el.parentElement?.closest(MESSAGE_BOUNDARY) &&
      !el.closest(EXCLUDED_CONTENT) && displayedMessage(el,win) &&
      (el.matches(ASSISTANT) || rolelessAssistant(el,win)));
    const last = assistants.at(-1) || null;
    const busy = !!stopButton || streaming(last);
    const answerComplete = !busy && assistantCompleted(last);
    return {ok:true,route,form,editor,sendButton,stopButton,users,assistants,
      replyState:users.at(-1)?.closest('[data-talvt-turn-state]')?.getAttribute('data-talvt-turn-state')??null,
      busy,idle:!busy && (!last || answerComplete),answerComplete,
      draft:editorText(editor),rich:!!editor.querySelector?.(RICH) || noneditableContent(editor) || !!form.querySelector(ATTACHMENTS) ||
        [...form.querySelectorAll('input[type="file"]')].some(input=>input.files?.length)};
  }
  function prepare(text,initial) {
    if(!initial?.ok || !initial.idle || initial.rich || initial.draft!=='' ||
      typeof text!=='string' || !text || initial.editor.readOnly || initial.editor.disabled ||
      initial.editor.getAttribute('aria-disabled')==='true')
      return {ok:false,reason:'原生输入框并非可编辑的空草稿'};
    initial.editor.focus();
    const fresh=inspect();
    if(doc.activeElement!==initial.editor || !fresh.ok || fresh.route!==initial.route ||
      fresh.form!==initial.form || fresh.editor!==initial.editor ||
      !fresh.idle || fresh.rich || fresh.draft!=='')
      return {ok:false,reason:'会话、输入框或原生草稿已改变'};
    const before={users:[...fresh.users],userTexts:fresh.users.map(messageText),route:fresh.route};
    // Use the browser editing command, as workspace-chatgpt.js does. Never
    // focus again after the empty-draft, attachment and unique-editor checks.
    if(typeof doc.execCommand!=='function')return {ok:false,reason:'浏览器不支持安全编辑命令'};
    if(fresh.editor.isContentEditable){
      const selection=win.getSelection();
      if(!selection || selection.rangeCount!==1 ||
        !(selection.anchorNode===fresh.editor || fresh.editor.contains(selection.anchorNode)) ||
        !(selection.focusNode===fresh.editor || fresh.editor.contains(selection.focusNode)))
        return {ok:false,reason:'无法确认原生输入框光标'};
    }
    try{if(!doc.execCommand('insertText',false,text))return {ok:false,reason:'网页编辑器未接收待发内容'};}
    catch{return {ok:false,reason:'原生编辑结果未知'};}
    const filled=inspect();
    if(!filled.ok || filled.route!==before.route || filled.form!==fresh.form ||
      filled.editor!==fresh.editor)
      return {ok:false,reason:'填入内容后网页编辑器身份变化'};
    if(filled.rich)return {ok:false,reason:'官网将待发文本转换为附件或不可编辑内容，未发送'};
    if(filled.draft!==text)
      return {ok:false,reason:'待发文本读回不一致（预期 '+text.length+'，实际 '+filled.draft.length+' 字符），未发送'};
    const token={route:before.route,form:fresh.form,editor:fresh.editor,text,before};
    tokens.add(token);
    return {ok:true,token};
  }
  const tokens=new WeakSet(),attempted=new WeakSet();
  // Read-only exact composer proof: no click, no Enter, no token consumption.
  function verifyPreparedDraft(token){
    if(!tokens.has(token)||attempted.has(token))return null;
    const fresh=inspect();
    if(!fresh.ok||!fresh.idle||fresh.rich||fresh.route!==token.route||fresh.form!==token.form||
      fresh.editor!==token.editor||fresh.draft!==token.text||fresh.users.length!==token.before.users.length||
      fresh.users.some((node,i)=>node!==token.before.users[i]||messageText(node)!==token.before.userTexts[i]))return null;
    return fresh.draft;
  }
  function discardPreparedDraft(token){
    if(verifyPreparedDraft(token)===null||doc.activeElement!==token.editor||typeof doc.execCommand!=='function')return false;
    if(token.editor.isContentEditable){
      const selection=win.getSelection();
      if(!selection)return false;
      const range=doc.createRange();
      range.selectNodeContents(token.editor);
      selection.removeAllRanges();
      selection.addRange(range);
    }else{
      if(typeof token.editor.setSelectionRange!=='function')return false;
      token.editor.setSelectionRange(0,token.text.length);
    }
    if(verifyPreparedDraft(token)===null||doc.activeElement!==token.editor)return false;
    tokens.delete(token);
    try{return doc.execCommand('delete',false,null)&&inspect().draft==='';}
    catch{return false;}
  }
  function commit(token) {
    if(!tokens.has(token)||attempted.has(token))return {ok:false,reason:'未知或已尝试的发送，禁止重试'};
    // All checks are repeated on a separate poll to allow React to enable the
    // native button. A changed editor, draft, route, or prior user messages is
    // a hard failure before any send; it is never repaired with a second click.
    const fresh=inspect();
    // Name the failed guard without exposing draft/result/history bytes.
    // This is diagnostic only: every mismatch still blocks the sole send.
    const changed=reason=>({ok:false,stage:'before-click',reason:'准备发送期间'+reason+'；未点击发送'});
    if(!fresh.ok)return changed('原生输入框无法确认：'+fresh.reason);
    if(fresh.route!==token.route)return changed('会话地址已变化');
    if(fresh.form!==token.form)return changed('原生输入表单已替换');
    if(fresh.editor!==token.editor)return changed('原生输入框身份已变化');
    if(fresh.rich)return changed('原生输入框出现附件或富内容');
    if(fresh.draft!==token.text)return changed('原生草稿与待发结果不一致');
    if(fresh.users.length!==token.before.users.length)return changed('用户消息数量已变化');
    for(let i=0;i<fresh.users.length;i++){
      if(fresh.users[i]!==token.before.users[i])return changed('第 '+(i+1)+' 条用户消息节点已替换');
      if(messageText(fresh.users[i])!==token.before.userTexts[i])return changed('第 '+(i+1)+' 条用户消息正文已变化');
    }
    if(fresh.busy)return {ok:false,stage:'before-click',reason:'网站开始了其他回复'};
    if(!fresh.sendButton || !fresh.idle || fresh.sendButton.disabled ||
      fresh.sendButton.getAttribute('aria-disabled')==='true')
      return {ok:false,retry:true};
    // After this click the outcome is UNKNOWN until an exact new user turn is seen.
    attempted.add(token); // even a throwing click consumes the sole attempt
    try {fresh.sendButton.click();}
    catch {return {ok:false,stage:'after-click',reason:'原生发送点击结果未知'};}
    return {ok:true,before:token.before};
  }
  function confirm(before,text,snapshot) {
    if (!snapshot.ok || snapshot.route!==before.route) return false;
    // ChatGPT may evict the oldest rendered turns after sending. Require an
    // unchanged contiguous suffix ending at the same current user node, plus
    // exactly one new result. Never accept remounted/replaced current turns,
    // internal gaps, additional user messages or a missing request anchor.
    if (!before.users.length || snapshot.users.length<2) return false;
    const offset=before.users.indexOf(snapshot.users[0]);
    if (offset<0 || snapshot.users.length!==before.users.length-offset+1 ||
      before.users.slice(offset).some((node,i)=>snapshot.users[i]!==node ||
        messageText(node)!==before.userTexts[offset+i])) return false;
    const newMessage=snapshot.users.at(-1);
    return !before.users.includes(newMessage) && messageText(newMessage) === text;
  }

  // A read-only observation after the frozen user trigger, never a second send.
  function readUserMessagesAfter(anchorMessageId){
    if(typeof anchorMessageId!=='string'||!/^[A-Za-z0-9._:-]{8,128}$/u.test(anchorMessageId))return null;
    const snap=inspect();
    if(!snap.ok||!snap.route?.startsWith('c/'))return null;
    const ids=snap.users.map(node=>officialUserId(node,doc));
    const index=ids.indexOf(anchorMessageId);
    if(index<0||ids.lastIndexOf(anchorMessageId)!==index||
      snap.users.length-index-1>32)return null;
    const messages=snap.users.slice(index+1).map(node=>({
      messageId:officialUserId(node,doc),text:messageText(node)
    }));
    if(messages.some(row=>typeof row.messageId!=='string'||
      !/^[A-Za-z0-9._:-]{8,128}$/u.test(row.messageId)||
      typeof row.text!=='string'||!row.text||
      new TextEncoder().encode(row.text).byteLength>8192)||
      new Set(messages.map(row=>row.messageId)).size!==messages.length||
      messages.some(row=>row.messageId===anchorMessageId))return null;
    return {route:snap.route,anchorMessageId,messages};
  }

  function readUserMessageById(messageId){
    if(typeof messageId!=='string'||!/^[A-Za-z0-9._:-]{8,128}$/u.test(messageId))return null;
    const snap=inspect();
    if(!snap.ok||!snap.route?.startsWith('c/'))return null;
    const candidates=snap.users.filter(node=>officialUserId(node,doc)===messageId);
    if(candidates.length!==1)return null;
    const text=messageText(candidates[0]);
    if(typeof text!=='string'||!text||new TextEncoder().encode(text).byteLength>8192)return null;
    return {messageId,text,route:snap.route};
  }
  return Object.freeze({inspect,prepare,verifyPreparedDraft,discardPreparedDraft,commit,confirm,readUserMessagesAfter,readUserMessageById});
}
