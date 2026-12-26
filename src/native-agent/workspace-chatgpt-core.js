// Shared fixed-browser ChatGPT document helpers. This internal module owns no
// Task admission or WebFlow routing policy; Task consumers use the validating
// workspace-chatgpt.js wrapper. Settings/Native file consumers do not import
// Task-only business code merely to inspect or fill their bound document.
export function isChatGPTURL(value){
  try{const url=new URL(value);return !url.username&&!url.password&&
    ['https://chatgpt.com','https://chat.openai.com'].includes(url.origin);}catch{return false;}
}
export function chatGPTConversationId(value){
  if(!isChatGPTURL(value))return null;
  return new URL(value).pathname.match(/(?:^|\/)c\/([A-Za-z0-9-]+)\/?$/)?.[1]||null;
}

// Chrome serializes this function into the extension's ISOLATED world. It
// exposes no listener, Native RPC, credentials, or model API to the page.
export function inspectChatGPTEditsOnPage({expectedUrl,requestId,identityOnly=false,readUserMessage=false,accountOnly=false,submissionProgress=false,
  protocols=['opendesk.workspace.edit.v1'],documentProtocols=[],requestIds,requireUserEcho=false,resultId=null,requireComplete=false,taskIntent=false,fileRequest=false,eventText=false,witness,localAgent=false}){
  const error=(code,message)=>({ok:false,error:{code,message,outcome:'NOT_DISPATCHED'}});
  // Keep these literals inside the serialized function: Chrome does not carry
  // module bindings into ISOLATED. Existing callers still select the old intent.
  const knownIntentProtocols=['opendesk.task.intent.v1','webflow.task.intent.v1','webflow.task.intent.v2'];
  // Only the fixed adapter supplies witnessed document routes. They are
  // absent on every existing Task, file and workspace read.
  const extra=taskIntent&&!fileRequest&&!localAgent?documentProtocols:[];
  const intentProtocols=[...protocols.filter(protocol=>knownIntentProtocols.includes(protocol)),...extra];
  if(!intentProtocols.length)intentProtocols.push('opendesk.task.intent.v1');
  const webFlow=taskIntent&&(extra.length>0||intentProtocols.some(protocol=>protocol.startsWith('webflow.task.intent.')));
  const selectIndependentTask=webFlow&&!fileRequest&&!localAgent;
  const taskError=(code,message,diagnosticReason)=>({...error(code,message),
    ...(selectIndependentTask&&diagnosticReason?{diagnosticReason}:{})});
  const hasIntentFields=(value,protocol)=>{
    const fields=protocol==='webflow.task.intent.v2'?['protocol','candidateId','taskId','args']:
      ['protocol','candidateId','taskId','targetUrl','args'];
    if(protocol==='webflow.task.intent.v2'&&Object.hasOwn(value,'returnMode'))fields.push('returnMode');
    return Object.keys(value).length===fields.length&&fields.every(key=>Object.hasOwn(value,key));
  };
  if(eventText&&(!identityOnly||taskIntent))return error('E_SCHEMA','固定事件原文仅供文件身份快照使用。');
  const strictReply=webFlow||fileRequest||eventText||localAgent;
  if(localAgent)protocols=['opendesk.local-agent.command.v1'];
  const url=location.href;
  if(url!==expectedUrl||!['https://chatgpt.com','https://chat.openai.com'].includes(location.origin))
    return error('E_CHAT_TARGET','对话页面已经切换，请重新绑定当前对话。');
  const hidden=node=>{
    if(node.closest('[hidden],[aria-hidden="true"]'))return true;
    for(let part=node;part;part=part.parentElement){const style=globalThis.getComputedStyle?.(part);
      if(style?.display==='none'||style?.visibility==='hidden'||style?.visibility==='collapse')return true;}
    return false;
  };
  const modernSelector='[data-chatgpt-search-unit-key$=":user"],[data-content-search-unit-key$=":assistant"]';
  const uuidSelector='[data-chatgpt-search-message-ids]';
  const messageBoundary='[data-message-author-role],'+modernSelector+','+uuidSelector;
  // A read of history may outlive its turn. Reuse the admission witness
  // without reading the current message text or requiring a complete reply.
  const accountIdentity=()=>{
    // The current shell keeps the collapsed and expanded navigation in the
    // same document. Only the active menu outside conversation content counts.
    const legacy='[data-testid="accounts-profile-button"],[data-testid="profile-button"]';
    const menu='aside :is([data-app-navigation-rail],[data-sidebar-navigation-root]) button[aria-haspopup="menu"]'+
      ':is([aria-label="打开个人资料菜单"],[aria-label="Open profile menu"])';
    const controls=[...document.querySelectorAll(legacy+','+menu)]
      .filter(control=>!hidden(control)&&!control.closest(messageBoundary+',blockquote,pre,[contenteditable],[inert],main,[data-opendesk-ui-owner]'));
    if(controls.length!==1)return null;
    const [button]=controls;
    const userId=button.getAttribute('data-user-id');
    const accountId=button.getAttribute('data-account-id');
    const root=document.documentElement;
    const shellUser=root?.getAttribute('data-theme-user-id');
    const shellAccount=root?.getAttribute('data-theme-account-id');
    // Theme metadata is not a login signal by itself. Require the complete
    // pair and the official profile control. Never infer it from name/avatar.
    if(shellUser!=null||shellAccount!=null){
      if(!/^user-[a-zA-Z0-9]{24}$/.test(shellUser)||
        !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(shellAccount)||
        (userId!==null&&userId!==shellUser)||(accountId!==null&&accountId!==shellAccount)||
        (!button.matches(menu)&&userId===null))return null;
      return [shellUser,shellAccount];
    }
    if(!button.matches(legacy))return null;
    const valid=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{8,128}$/u.test(id);
    return valid(userId)&&(accountId===null||valid(accountId))?[userId,accountId]:null;
  };
  if(accountOnly&&identityOnly)return {ok:true,url,accountIdentity:accountIdentity()};
  // The current official DOM can omit the assistant role on the content
  // wrapper. Trust only one UUID and its immediate parent's sole visible role
  // heading; a complete turn can contain BOTH roles and proves no ownership.
  const rolelessAssistant=node=>{
    if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(node.getAttribute('data-chatgpt-search-message-ids')||''))return false;
    if(['data-message-author-role','data-chatgpt-search-unit-key','data-content-search-unit-key']
      .some(attr=>node.getAttribute(attr)!==null))return false;
    const parent=node.parentElement;
    if(!parent||['data-message-author-role','data-chatgpt-search-unit-key','data-content-search-unit-key']
      .some(attr=>parent.getAttribute(attr)!==null))return false;
    if([...parent.querySelectorAll(uuidSelector)].filter(part=>part.parentElement===parent).length!==1)return false;
    const headings=[...parent.querySelectorAll('[data-conversation-role]')];
    return headings.length===1&&headings[0].getAttribute('data-conversation-role')==='assistant'&&
      !hidden(headings[0])&&!node.contains(headings[0]);
  };
  const explicitSelector='[data-message-author-role="user"],[data-message-author-role="assistant"],'+modernSelector;
  const messages=[...document.querySelectorAll(explicitSelector+','+uuidSelector)]
    .filter(node=>!hidden(node)&&!node.closest('blockquote,[data-opendesk-file-data]')&&
      !node.parentElement?.closest(messageBoundary)&&
      (['user','assistant'].includes(node.getAttribute('data-message-author-role'))||
        node.getAttribute('data-chatgpt-search-unit-key')?.endsWith(':user')||
        node.getAttribute('data-content-search-unit-key')?.endsWith(':assistant')||rolelessAssistant(node)));
  let lastUser=-1;
  for(let index=0;index<messages.length;index++)if((messages[index].getAttribute('data-message-author-role')==='user'||messages[index].getAttribute('data-chatgpt-search-unit-key')?.endsWith(':user')))lastUser=index;
  const local=globalThis.__opendeskWorkspaceChatV1||(globalThis.__opendeskWorkspaceChatV1={turns:new WeakMap(),counter:0,fills:new Map()});
  local.readerEpoch ||= crypto.randomUUID();
  const user=messages[lastUser];
  local.userTexts ||= new WeakMap();
  if(user&&(!local.turns.has(user)||local.userTexts.get(user)!==(user.textContent||''))){
    local.turns.set(user,'turn-'+(++local.counter));local.userTexts.set(user,user.textContent||'');
  }
  const turnKey=user?local.turns.get(user):'no-user';
  const userContent=user?.querySelector?.('[data-testid="message-content"],[data-message-content],.whitespace-pre-wrap')||user;
  const userText=userContent?.innerText??userContent?.textContent??'';
  if(eventText&&new TextEncoder().encode(userText).length>512*1024)
    return error('E_CHAT_LIMIT','当前用户消息过长，无法核对完整版本。');
  const userIdentity=readUserMessage&&user&&new TextEncoder().encode(userText).length<=32*1024?{userText}:{};
  const messageId=node=>{
    const direct=node.getAttribute('data-message-id');
    const modern=node.getAttribute('data-chatgpt-search-message-ids');
    const ids=modern===null?[]:[...new Set(modern.trim().split(/\s+/))];
    const modernId=ids.length===1&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(ids[0])?ids[0]:null;
    const officialId=direct||modernId;
    const valid=(direct===null||/^[A-Za-z0-9._:-]{8,128}$/u.test(direct))&&
      (modern===null||modernId!==null)&&(direct===null||modern===null||direct===modernId);
    const matches=valid&&officialId?[...document.querySelectorAll('[data-message-id],[data-chatgpt-search-message-ids]')]
      .filter(node=>node.getAttribute('data-message-id')===officialId||
        (node.getAttribute('data-chatgpt-search-message-ids')||'').trim().split(/\s+/).includes(officialId)):[];
    return matches.length===1&&matches[0]===node?officialId:null;
  };
  if(readUserMessage&&user){
    const id=messageId(user);
    if(id)userIdentity.officialUserMessageId=id;
  }
  const stop=[...document.querySelectorAll('[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="停止生成"],'+
    'form[data-chatgpt-composer] button:is([aria-label="停止"],[aria-label="Stop"])')].some(node=>!hidden(node));
  const turnAnswers=lastUser<0?[]:messages.slice(lastUser+1);
  const answer=taskIntent?turnAnswers.slice(-1):turnAnswers;
  if(readUserMessage&&webFlow&&turnAnswers.length===1&&intentProtocols.includes('webflow.task.intent.v2')){
    const id=messageId(answer[0]);
    if(id)userIdentity.officialAssistantMessageId=id;
    // Match the installed 0.2.3 script's responseText() in this exact reply.
    // A code block can have a visible heading outside its JSON payload.
    if(taskIntent&&id){
      for(const selector of ['[data-testid="message-content"]','.markdown','[data-markdown-text-style="assistant-message"]']){
        const nodes=answer[0].querySelectorAll(selector);
        if(!nodes.length)continue;
        if(nodes.length===1)userIdentity.completeReply=nodes[0].innerText;
        break;
      }
      if(!Object.hasOwn(userIdentity,'completeReply')&&answer[0].matches('[data-content-search-unit-key$=":assistant"]'))
        userIdentity.completeReply=answer[0].innerText;
      if(typeof userIdentity.completeReply!=='string'||new TextEncoder().encode(userIdentity.completeReply).length>65536)
        delete userIdentity.completeReply;
    }
    const account=accountIdentity();
    if(account)userIdentity.accountIdentity=account;
  }
  const streaming=stop||answer.some(node=>{const turn=node.closest('[data-talvt-turn-state]');
    return turn&&turn.getAttribute('data-talvt-turn-state')!=='complete';})||answer.some(node=>node.matches('[data-is-streaming="true"],.result-streaming')||node.closest('[data-is-streaming="true"],.result-streaming')||node.querySelector('[data-is-streaming="true"],.result-streaming'))||
    (webFlow||localAgent||submissionProgress)&&answer.some(node=>node.closest('[aria-busy="true"]')||node.querySelector('[aria-busy="true"]'));
  if(submissionProgress&&identityOnly){
    if(lastUser!==0||turnAnswers.length>1||!messageId(user)||!userText||new TextEncoder().encode(userText).length>32768)
      return error('E_CHAT_PROGRESS','无法核对唯一提交的用户消息');
    const reply=turnAnswers[0];
    const result={ok:true,url,accountIdentity:accountIdentity(),userText};
    if(streaming)return {...result,targetStage:'generating'};
    if(!reply)return {...result,targetStage:'submitted'};
    const complete=reply.closest('[data-talvt-turn-state="complete"]')||
      reply.querySelector('[data-testid="copy-turn-action-button"],[data-assistant-message-actions]');
    if(!complete||hidden(complete)||!messageId(reply)||!reply.textContent?.trim())
      return {...result,targetStage:'submitted'};
    return {...result,targetStage:'reply-observed'};
  }
  if(strictReply&&turnAnswers.length>1)return error('E_EDIT_AMBIGUOUS','最新用户消息后存在多个回答，无法确认唯一任务。');
  if(strictReply&&answer.length&&!streaming){
    const node=answer[0],turn=node.closest('[data-talvt-turn-state]');
    const actions=node.querySelector('[data-testid="copy-turn-action-button"],[data-assistant-message-actions]');
    if(turn?.getAttribute('data-talvt-turn-state')!=='complete'&&(!actions||hidden(actions)))
      return error('E_CHAT_INCOMPLETE','无法确认最新回答已经完整结束，未读取任务。');
  }
  // Keep both node identity and its observed text revision. Regenerating an
  // answer under the same user message must not preserve an approved proposal.
  if(witness&&(witness.user!==user||turnAnswers.length!==1||witness.answer!==turnAnswers[0]))
    return error('E_CHAT_TARGET','发现见证与当前原始消息节点不一致。');
  let answerKey=null,answerText;
  if(answer.length&&!streaming){
    local.answers ||= new WeakMap();let total=0;
    const keys=[];
    for(const node of answer){
      let text=node.textContent||'';total+=text.length;
      if(total>400*1024)return error('E_CHAT_LIMIT','当前回答过长，无法核对完整版本。');
      // Copy feedback and reply actions are not answer revisions. Retain the
      // code language header and ordinary body buttons; only known controls
      // are omitted, on a detached copy so the live node identity is unchanged.
      if(node.cloneNode){
        const body=node.cloneNode(true);
        for(const control of body.querySelectorAll('[data-assistant-message-actions],[data-testid="copy-turn-action-button"],[data-markdown-copy="exclude"] button'))control.remove();
        text=body.textContent||'';
        // Readiness only: never normalize the exact version text above. The
        // official complete marker may precede hydration of the actual body.
        if(strictReply||taskIntent||requireComplete||readUserMessage){
          for(const metadata of body.querySelectorAll('[data-conversation-role="assistant"],[data-markdown-copy="exclude"]'))metadata.remove();
          if(!body.textContent.trim())return error('E_CHAT_INCOMPLETE','最新回答正文尚未就绪，未绑定任务。');
        }
      }
      if(eventText)answerText=text;
      let item=local.answers.get(node);
      if(!item){item={id:'answer-'+(++local.counter),revision:0,text};local.answers.set(node,item);}
      else if(item.text!==text){item.revision++;item.text=text;}
      keys.push(item.id+':'+item.revision);
    }
    answerKey=keys.join('/');
  }
  // Deny file fallback when the answer contains a Task or Local Agent marker,
  // including mixed, malformed or quoted candidates.
  const taskIdentity=identityOnly&&(readUserMessage||eventText)?{taskIntentPresent:answer.some(node=>{
    const text=node.textContent||'',pattern=/(?:opendesk\.task\.(?:intent|request)\.v1|webflow\.task\.intent\.v[12]|opendesk\.local-agent\.command\.v1)/;
    return text.length>400*1024||pattern.test(text)||pattern.test(text.replace(/\\u([a-f0-9]{4})/gi,
      (_escape,unit)=>String.fromCharCode(parseInt(unit,16))));
  })}:{};
  if(identityOnly&&!requireComplete&&!eventText)return {ok:true,url,turnKey,answerKey,answerComplete:!!answerKey,...userIdentity,...taskIdentity,
    ...(resultId?{resultObserved:userText.includes(resultId)}:{})};
  if(streaming)return error('E_CHAT_STREAMING','ChatGPT 仍在生成，请等回答结束再处理。');
  if(lastUser<0)return error('E_CHAT_FORMAT','无法确认本轮回答边界，未执行请求。');
  if(lastUser===messages.length-1)return error('E_CHAT_PENDING','最新问题尚未出现回答，没有读取上一轮内容。');
  if(identityOnly)return {ok:true,url,turnKey,answerKey,answerComplete:true,...userIdentity,...taskIdentity,
    ...(eventText?{readerEpoch:local.readerEpoch,userText,answerText}:{})};
  const ids=requestIds||[requestId];
  if(requireUserEcho&&!ids.some(id=>id&&userText.includes(id)))
    return error('E_CHAT_TURN','最新用户消息没有本轮请求身份，未使用旧回答。');
  const blocks=[];let count=0,total=0,unmarkedRequest=false,unmarkedIntent=false,quotedIntent=false;
  for(const node of answer){
    for(const code of node.querySelectorAll('pre code,[data-code-block="true"] [data-code-block-source="true"] code')){
      const legacyOwner=code.closest('[data-message-author-role]'),modernOwner=code.closest(modernSelector),uuidOwner=code.closest(uuidSelector);
      if(hidden(code)||(!legacyOwner&&!modernOwner&&!uuidOwner)||(legacyOwner&&legacyOwner!==node)||(modernOwner&&modernOwner!==node)||
        (uuidOwner&&uuidOwner!==node)||code.closest('[data-opendesk-file-data]'))continue;
      const quoted=!!code.closest('blockquote');
      if(quoted&&!selectIndependentTask)continue;
      if(++count>128)return error('E_CHAT_LIMIT','当前回答代码块过多。');
      const text=code.textContent||'';total+=text.length;
      if(total>400*1024)return error('E_CHAT_LIMIT','当前回答过长，未处理。');
      let label=(code.getAttribute?.('class')||'')+' '+(code.parentElement?.getAttribute?.('data-language')||'');
      // Current ChatGPT renders block code without <pre>. Only its source
      // container supplies text; the separate action-bar language label must
      // never include copy-button text or an unrelated block's header.
      const surface=code.closest('[data-code-block="true"]'),source=code.closest('[data-code-block-source="true"]');
      if(surface&&source?.closest('[data-code-block="true"]')===surface){
        const header=surface.querySelector('[data-markdown-copy="exclude"]'),language=header?.querySelector('div');
        if(language&&!hidden(language)&&header.closest('[data-code-block="true"]')===surface)
          label+=' '+(language.textContent||'').trim();
      }
      let value,protocol,parsed=false;try{value=JSON.parse(text);protocol=value?.protocol;parsed=true;}catch{}
      if(localAgent&&protocol!==protocols[0])return error('E_CHAT_FORMAT','Expected one standalone local agent JSON code block.');
      const intentMarked=(webFlow?/(?:^|\s)(?:language-)?opendesk-task(?:\s|$)/u:/\b(?:language-)?opendesk-task\b/).test(label);
      const marked=/\b(?:language-)?opendesk-(?:edit|request)\b/.test(label)||taskIntent&&intentMarked;
      if(taskIntent){
        const knownProtocol=knownIntentProtocols.includes(protocol);
        const incompleteIntent=!parsed&&text.trim().startsWith('{')&&knownIntentProtocols.some(p=>text.includes('"'+p+'"'));
        if(selectIndependentTask){
          const recognizable=knownProtocol&&hasIntentFields(value,protocol);
          if(quoted){quotedIntent||=intentMarked||recognizable;continue;}
          if(!intentMarked){
            unmarkedRequest||=knownProtocol||incompleteIntent;
            unmarkedIntent||=recognizable;
            continue;
          }
        }
        if(!intentMarked&&!knownProtocol&&!incompleteIntent)continue;
        if(!intentMarked)unmarkedRequest=true;
      }
      if(!taskIntent&&!marked&&!protocols.includes(protocol)&&
        !(text.trim().startsWith('{')&&protocols.some(p=>text.includes('"'+p+'"'))))continue;
      if(protocol==='opendesk.workspace.request.v1'&&!/\b(?:language-)?opendesk-request\b/.test(label))unmarkedRequest=true;
      if(fileRequest&&protocol==='opendesk.workspace.edit.v1'&&!/\b(?:language-)?opendesk-edit\b/.test(label))unmarkedRequest=true;
      // Count every admissible block before protocol or nonce validation.
      blocks.push(text);
      if(blocks.length>1)return taskError('E_EDIT_AMBIGUOUS','当前回答包含多个请求或提案，请让模型只返回一个。','multiple-task-blocks');
    }
  }
  if(unmarkedRequest&&(selectIndependentTask?blocks.length===0:blocks.length===1))
    return taskError('E_CHAT_REQUEST_MARKER',taskIntent?'对话任务必须在明确标记的 opendesk-task 代码块中。':'读取请求必须在明确标记的 opendesk-request 代码块中，未执行正文中的示例。',
      unmarkedIntent?'missing-task-marker':undefined);
  if(blocks.length!==1)return taskError('E_CHAT_FORMAT','本轮完整回答没有唯一的 OpenDesk 请求或提案。',
    quotedIntent?'quoted-task-protocol':'no-task-protocol');
  if(taskIntent){
    let value;try{value=JSON.parse(blocks[0]);}catch{return taskError('E_CHAT_FORMAT','任务意图必须是完整 JSON。','invalid-task-json');}
    if(!intentProtocols.includes(value?.protocol))return taskError('E_CHAT_FORMAT','任务意图不属于本次选择的协议。','invalid-task-protocol');
    if(value.protocol==='webflow.task.intent.v1'&&
      !hasIntentFields(value,value.protocol))
      return taskError('E_CHAT_FORMAT','Web Flow V1 任务必须严格包含五个意图字段。','invalid-task-fields');
    if(value.protocol==='webflow.task.intent.v2'){
      if(!hasIntentFields(value,value.protocol))
        return taskError('E_CHAT_FORMAT','Web Flow V2 任务必须严格包含原四个意图字段，或增加 returnMode，不包含 targetUrl。','invalid-task-fields');
    }
  }
  if(!taskIntent&&!localAgent&&!ids.some(id=>id&&blocks[0].includes(id)))return error('E_REQUEST_CONTEXT','回答的请求身份已过期，未执行。');
  return {ok:true,url,turnKey,answerKey,blocks,...userIdentity,assistantFragments:answer.length,resultObserved:!!resultId&&userText.includes(resultId)};
}

// Uses the browser's editing command so the actual contenteditable editor can
// handle the edit. No DOM value assignment, fabricated input event or private
// ChatGPT endpoint. Successful insertion is NOT a message send.
export function fillChatGPTComposerOnPage({expectedUrl,text,operationId,expectedTurnKey}){
  const error=(code,message,outcome='NOT_DISPATCHED')=>({ok:false,error:{code,message,outcome}});
  if(location.href!==expectedUrl||!['https://chatgpt.com','https://chat.openai.com'].includes(location.origin))
    return error('E_CHAT_TARGET','目标对话已经切换，未回填。');
  if(typeof text!=='string'||new TextEncoder().encode(text).length>200*1024||typeof operationId!=='string')
    return error('E_CHAT_LIMIT','待回填结果超出文本预算。');
  const hidden=node=>{
    if(node.closest('[hidden],[aria-hidden="true"]'))return true;
    for(let p=node;p;p=p.parentElement){const s=globalThis.getComputedStyle?.(p);
      if(s?.display==='none'||s?.visibility==='hidden'||s?.visibility==='collapse')return true;}
    return false;
  };
  if([...document.querySelectorAll('[data-testid="stop-button"],button[aria-label="Stop generating"],button[aria-label="停止生成"],[data-is-streaming="true"],.result-streaming')].some(n=>!hidden(n)))
    return error('E_CHAT_STREAMING','ChatGPT 仍在生成，结果已保留，稍后可重试回填。');
  const local=globalThis.__opendeskWorkspaceChatV1;
  const userSelector='[data-message-author-role="user"],[data-chatgpt-search-unit-key$=":user"]';
  const userNodes=()=>[...document.querySelectorAll(userSelector)].filter(n=>!hidden(n)&&
    !n.closest('blockquote,[data-opendesk-file-data]')&&!n.parentElement?.closest(userSelector));
  const users=userNodes();
  const turnKey=users.length?(local?.userTexts?.get(users.at(-1))===(users.at(-1).textContent||'')?local?.turns.get(users.at(-1)):null):'no-user';
  if(!local||turnKey!==expectedTurnKey)return error('E_CHAT_TURN','对话已进入另一轮，未回填迟到结果。');
  const previous=local.fills.get(operationId);
  if(previous)return error('E_CHAT_REPLAY',previous==='filled'?'本结果已经回填过；不会重复插入或发送。':'上次回填结果未知，请先检查网页输入框。',previous==='filled'?'NOT_DISPATCHED':'OUTCOME_UNKNOWN');
  const editors=[...document.querySelectorAll('#prompt-textarea,textarea[data-testid="prompt-textarea"],form[data-chatgpt-composer] [data-composer-markdown][contenteditable="true"][role="textbox"]')].filter(n=>!hidden(n));
  if(editors.length!==1)return error('E_CHAT_COMPOSER','未找到唯一的 ChatGPT 输入框，结果已保留。');
  const editor=editors[0],textarea=editor.tagName==='TEXTAREA';
  if(!textarea&&editor.getAttribute('contenteditable')!=='true'||editor.disabled||editor.getAttribute('aria-disabled')==='true')
    return error('E_CHAT_COMPOSER','当前输入框不支持安全编辑。');
  const form=editor.closest('form');
  if(!form)return error('E_CHAT_COMPOSER','无法核对输入框所属表单。');
  const hasFiles=[...form.querySelectorAll('input[type="file"]')].some(input=>input.files?.length);
  const attachments=form.querySelector('[data-testid="file-thumbnail"],[data-testid*="attachment-preview"],[data-testid*="file-preview"],[data-file-id],[data-upload-id],button[aria-label="Remove file"],button[aria-label="移除文件"]');
  if((textarea?editor.value:editor.textContent)||hasFiles||attachments||editor.querySelector('img,[contenteditable="false"]'))
    return error('E_CHAT_DRAFT','输入框已有草稿或附件，未覆盖。请先处理原草稿，再重试回填。');
  if(typeof document.execCommand!=='function')return error('E_CHAT_COMPOSER','浏览器不提供受支持的编辑命令。');
  if(local.fills.size>=128)return error('E_CHAT_LIMIT','本页面回填记录已达上限，请重新加载并绑定。');
  editor.focus();
  if(document.activeElement!==editor||location.href!==expectedUrl)
    return error('E_CHAT_COMPOSER','无法可靠聚焦目标输入框，未输入。');
  // focus can synchronously restore a website's saved draft. Recheck AFTER
  // that event before the edit, and confirm this is still the live composer.
  const focused=[...document.querySelectorAll('#prompt-textarea,textarea[data-testid="prompt-textarea"],form[data-chatgpt-composer] [data-composer-markdown][contenteditable="true"][role="textbox"]')].filter(n=>!hidden(n));
  const currentUsers=userNodes();
  if(focused.length!==1||focused[0]!==editor||editor.isConnected===false||editor.closest('form')!==form||
    (currentUsers.length?(local.userTexts.get(currentUsers.at(-1))===(currentUsers.at(-1).textContent||'')?local.turns.get(currentUsers.at(-1)):null):'no-user')!==expectedTurnKey||location.href!==expectedUrl)
    return error('E_CHAT_TARGET','聚焦期间页面或输入框发生变化，未输入。');
  if((textarea?editor.value:editor.textContent)||[...form.querySelectorAll('input[type="file"]')].some(i=>i.files?.length)||
    form.querySelector('[data-testid="file-thumbnail"],[data-testid*="attachment-preview"],[data-testid*="file-preview"],[data-file-id],[data-upload-id],button[aria-label="Remove file"],button[aria-label="移除文件"]')||editor.querySelector('img,[contenteditable="false"]'))
    return error('E_CHAT_DRAFT','聚焦时网页恢复了草稿或附件，未覆盖。');
  if(!textarea){
    const selection=document.getSelection?.();
    if(!selection||selection.rangeCount!==1||
      !(selection.anchorNode===editor||editor.contains(selection.anchorNode))||
      !(selection.focusNode===editor||editor.contains(selection.focusNode)))
      return error('E_CHAT_COMPOSER','无法确认光标位于目标输入框内，未输入。');
  }
  local.fills.set(operationId,'unknown');
  let accepted=false;
  try{accepted=document.execCommand('insertText',false,text);}catch{}
  const liveEditors=[...document.querySelectorAll('#prompt-textarea,textarea[data-testid="prompt-textarea"],form[data-chatgpt-composer] [data-composer-markdown][contenteditable="true"][role="textbox"]')].filter(n=>!hidden(n));
  if(liveEditors.length!==1||liveEditors[0]!==editor||editor.isConnected===false)
    return error('E_CHAT_FILL_UNKNOWN','编辑时输入框被替换，不能核对结果；请检查网页。','OUTCOME_UNKNOWN');
  // Same observed source-line shape as chatgpt-bridge-site's editorText.
  // This function is serialized alone by Chrome, so it cannot import that
  // module closure. CSS innerText paragraph spacing is not submitted text.
  const lines=!textarea&&editor.hasAttribute?.('data-composer-markdown')?[...(editor.childNodes||[])]:[];
  const sourceLines=lines.length>0&&lines.every(node=>node.nodeType===1&&node.tagName==='P'&&
    !node.querySelector('br:not(.ProseMirror-trailingBreak)'));
  const content=sourceLines?lines.map(node=>node.textContent).join('\n'):textarea?editor.value:editor.innerText;
  const exact=content===text||(!textarea&&!sourceLines&&editor.textContent===text)||content===text+'\n';
  if(location.href!==expectedUrl)return error('E_CHAT_TARGET','回填期间对话切换，结果未知，请检查网页。','OUTCOME_UNKNOWN');
  if(!exact){
    if(!accepted&&!(textarea?editor.value:editor.textContent)){local.fills.delete(operationId);return error('E_CHAT_COMPOSER','输入框未接受编辑命令，结果已保留。');}
    // Native editing can return before the website has reconciled its
    // paragraph model. Keep the replay fence unknown and require the separate
    // read-only script task to prove exact bytes; this is not a filled ACK.
    if(accepted)return {ok:true,url:location.href,turnKey,filled:false,sent:false,
      interaction:'browser-insertText',readBackVerified:false,pendingReadBack:true};
    return error('E_CHAT_FILL_UNKNOWN','输入框内容未通过读回核对，请手动检查；不会重复插入。','OUTCOME_UNKNOWN');
  }
  local.fills.set(operationId,'filled');
  return {ok:true,url:location.href,turnKey,filled:true,sent:false,interaction:'browser-insertText',readBackVerified:true};
}

// A separate read-only round trip checks the live website editor after the
// insertion task has returned. A framework rollback cannot become "filled".
export function verifyChatGPTComposerOnPage({expectedUrl,text,operationId,expectedTurnKey}){
  const error=()=>({ok:false,error:{code:'E_CHAT_FILL_UNKNOWN',message:'网页输入框未保持已回填内容，请检查原对话；不会自动重试。',outcome:'OUTCOME_UNKNOWN'}});
  if(location.href!==expectedUrl)return error();
  const hidden=node=>{
    if(node.closest('[hidden],[aria-hidden="true"]'))return true;
    for(let p=node;p;p=p.parentElement){const style=globalThis.getComputedStyle?.(p);
      if(style?.display==='none'||style?.visibility==='hidden'||style?.visibility==='collapse')return true;}
    return false;
  };
  const local=globalThis.__opendeskWorkspaceChatV1;
  const userSelector='[data-message-author-role="user"],[data-chatgpt-search-unit-key$=":user"]';
  const users=[...document.querySelectorAll(userSelector)].filter(n=>!hidden(n)&&
    !n.closest('blockquote,[data-opendesk-file-data]')&&!n.parentElement?.closest(userSelector));
  if(!['filled','unknown'].includes(local?.fills.get(operationId))||(users.length?(local.userTexts?.get(users.at(-1))===(users.at(-1).textContent||'')?local.turns.get(users.at(-1)):null):'no-user')!==expectedTurnKey)return error();
  const editors=[...document.querySelectorAll('#prompt-textarea,textarea[data-testid="prompt-textarea"],form[data-chatgpt-composer] [data-composer-markdown][contenteditable="true"][role="textbox"]')].filter(n=>!hidden(n));
  if(editors.length!==1||editors[0].isConnected===false)return error();
  const editor=editors[0],textarea=editor.tagName==='TEXTAREA';
  // Keep the independent serialized read aligned with the insertion read.
  const lines=!textarea&&editor.hasAttribute?.('data-composer-markdown')?[...(editor.childNodes||[])]:[];
  const sourceLines=lines.length>0&&lines.every(node=>node.nodeType===1&&node.tagName==='P'&&
    !node.querySelector('br:not(.ProseMirror-trailingBreak)'));
  const value=sourceLines?lines.map(node=>node.textContent).join('\n'):textarea?editor.value:editor.innerText;
  if(value!==text&&value!==text+'\n'&&!(!textarea&&!sourceLines&&editor.textContent===text))return error();
  local.fills.set(operationId,'filled');
  return {ok:true,url:location.href,filled:true,sent:false,readBackVerified:true};
}

export async function assertChatGPTTarget(api,target){
  if(!target||!Number.isInteger(target.tabId)||typeof target.documentId!=='string'||!chatGPTConversationId(target.url))
    throw {code:'E_CHAT_TARGET',message:'请先绑定一个已有的官方 ChatGPT 对话。',outcome:'NOT_DISPATCHED'};
  const frame=await api.webNavigation.getFrame({tabId:target.tabId,frameId:0});
  if(frame?.documentId!==target.documentId||frame.url!==target.url)
    throw {code:'E_CHAT_TARGET',message:'对话已导航或切换，请重新选择并绑定。',outcome:'NOT_DISPATCHED'};
}

export async function readChatGPTEdit(api,target,requestId,{identityOnly=false,...options}={}){
  await assertChatGPTTarget(api,target);
  const rows=await api.scripting.executeScript({target:{tabId:target.tabId,documentIds:[target.documentId]},
    world:'ISOLATED',func:inspectChatGPTEditsOnPage,args:[{expectedUrl:target.url,requestId,identityOnly,...options}]});
  if(rows?.length!==1||rows[0].documentId!==target.documentId||rows[0].frameId!==0)
    throw {code:'E_CHAT_TARGET',message:'无法核对回答的页面身份，未导入内容。'};
  const result=rows[0].result;
  if(!result?.ok)throw result?.error||{code:'E_CHAT_FORMAT',message:'网页未返回可核对的回答。'};
  if(result.url!==target.url)throw {code:'E_CHAT_TARGET',message:'读取期间对话发生变化，请重新绑定。'};
  await assertChatGPTTarget(api,target);
  if(!identityOnly&&(!Array.isArray(result.blocks)||result.blocks.length!==1||typeof result.blocks[0]!=='string'))
    throw {code:'E_CHAT_FORMAT',message:'回答格式不完整，未处理。'};
  return result;
}

export async function fillChatGPTComposer(api,target,text,{operationId,turnKey,beforeInsert,beforeDispatch}={}){
  await assertChatGPTTarget(api,target);
  // Fixed trusted callers may recheck their own revocable disclosure grant at
  // the insertion boundary, after the asynchronous document lookup.
  if(beforeInsert)await beforeInsert();
  // No await between this trusted revocation fence and executeScript. Keep it
  // outside the injection catch: a rejected guard proves nothing was sent.
  if(beforeDispatch!==undefined){
    try{
      if(typeof beforeDispatch!=='function')throw {code:'E_SCHEMA',message:'回填派发检查必须是同步函数。'};
      const result=beforeDispatch();
      if(result!=null&&typeof result.then==='function'){
        // An async guard is never accepted, even if its Promise is settled.
        Promise.resolve(result).catch(()=>{});
        throw {code:'E_SCHEMA',message:'回填派发检查不能返回异步结果。'};
      }
    }catch(error){throw {code:error?.code||'E_CHAT_GUARD',message:error?.message||'回填前检查拒绝了操作。',outcome:'NOT_DISPATCHED'};}
  }
  let rows;
  try{rows=await api.scripting.executeScript({target:{tabId:target.tabId,documentIds:[target.documentId]},world:'ISOLATED',
    func:fillChatGPTComposerOnPage,args:[{expectedUrl:target.url,text,operationId,expectedTurnKey:turnKey}]});}
  catch{throw {code:'E_CHAT_FILL_UNKNOWN',message:'未收到回填结果，请先检查网页输入框。',outcome:'OUTCOME_UNKNOWN'};}
  const result=rows?.[0]?.result;
  if(rows?.length!==1||rows[0].documentId!==target.documentId||rows[0].frameId!==0||!result)
    throw {code:'E_CHAT_FILL_UNKNOWN',message:'回填响应无法核对，请检查原输入框。',outcome:'OUTCOME_UNKNOWN'};
  if(!result.ok)throw result.error;
  try{await assertChatGPTTarget(api,target);}catch{throw {code:'E_CHAT_TARGET',message:'回填后页面身份变化，请检查原对话；不会重试。',outcome:'OUTCOME_UNKNOWN'};}
  const provisional=result.pendingReadBack===true&&result.filled===false&&result.readBackVerified===false;
  if(result.url!==target.url||result.sent!==false||(!provisional&&(result.filled!==true||result.readBackVerified!==true)))
    throw {code:'E_CHAT_FILL_UNKNOWN',message:'未收到已验证的回填结果。',outcome:'OUTCOME_UNKNOWN'};
  let verification;
  try{verification=await api.scripting.executeScript({target:{tabId:target.tabId,documentIds:[target.documentId]},world:'ISOLATED',
    func:verifyChatGPTComposerOnPage,args:[{expectedUrl:target.url,text,operationId,expectedTurnKey:turnKey}]});}
  catch{throw {code:'E_CHAT_FILL_UNKNOWN',message:'未能独立核对网页输入框，请先检查原对话。',outcome:'OUTCOME_UNKNOWN'};}
  if(verification?.length!==1||verification[0].documentId!==target.documentId||verification[0].frameId!==0||
    verification[0].result?.ok!==true||verification[0].result?.url!==target.url)
    throw verification?.[0]?.result?.error||{code:'E_CHAT_FILL_UNKNOWN',message:'输入框独立读回不匹配。',outcome:'OUTCOME_UNKNOWN'};
  try{await assertChatGPTTarget(api,target);}catch{throw {code:'E_CHAT_TARGET',message:'最终回填核对期间页面已变化，请检查原对话。',outcome:'OUTCOME_UNKNOWN'};}
  return {...result,filled:true,readBackVerified:true,pendingReadBack:false};
}
