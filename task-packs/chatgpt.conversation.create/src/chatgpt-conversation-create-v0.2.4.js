// ChatGPT conversation Task 0.2.4. Draft only, on a fresh Controller-owned tab.
async function main() {
  const fail=(code,message)=>{const error=new Error(message);error.code=code;throw error;};
  const cfg=params??{};
  if(typeof cfg!=='object'||Array.isArray(cfg)||Object.keys(cfg).length!==2||
    !Object.hasOwn(cfg,'prompt')||!Object.hasOwn(cfg,'send')||cfg.send!==false||
    typeof cfg.prompt!=='string'||!cfg.prompt.trim()||cfg.prompt.length>3000)
    fail('E_CHAT_CREATE_PARAMS','Only a prompt and explicit send:false are allowed');
  const root='https://chatgpt.com/';
  if(await page.url()!==root)
    fail('E_CHAT_CREATE_TARGET','Only a fresh official ChatGPT root is allowed');
  const editor=page.locator('#prompt-textarea,form[data-chatgpt-composer] [data-composer-markdown][contenteditable="true"][role="textbox"],form[data-mobile-composer][data-logged-out] textarea#mobile-composer-prompt[data-mobile-composer-prompt][name="prompt"]');
  // Allow initial rendering, but never pick between multiple composers.
  for(let attempt=0;;attempt++){
    const count=await editor.count();
    if(count===1&&await editor.isVisible())break;
    if(count>1||attempt>=20)
      fail('E_CHAT_CREATE_EDITOR','Cannot uniquely identify the native composer');
    await page.waitForTimeout(250);
  }
  const attachments=page.locator('form [data-attachment-id],form [data-file-id],form [data-upload-id],form [data-testid*="attachment-preview"],form [data-testid*="file-preview"]');
  // Logged-out conversations can already contain turns at the root URL.
  const turns=page.locator('[data-message-author-role],[data-chatgpt-search-unit-key$=":user"],[data-content-search-unit-key$=":assistant"],[data-testid^="conversation-turn-"],[data-turn="user"],[data-turn="assistant"]');
  const generating=page.locator('[data-testid="stop-button"],[data-testid="composer-stop-button"],[data-is-streaming="true"],.result-streaming');
  const fresh=async()=>await attachments.count()===0&&await turns.count()===0&&
    await generating.count()===0&&await editor.count()===1&&await editor.isVisible()&&
    await page.url()===root;
  if(!await fresh()||await editor.inputValue()!=='')
    fail('E_CHAT_CREATE_DRAFT','Existing draft, upload, turn, generation or changed context');
  await editor.fill(cfg.prompt,{timeout:12000});
  if(await editor.inputValue()!==cfg.prompt||!await fresh())
    fail('E_CHAT_CREATE_READBACK','Native prompt readback or fresh-context verification failed');
  return {kind:'chatgpt.conversation.create.result',version:2,
    status:'draft-prepared',send:false,messageConfirmed:false,conversationId:null,
    conversationUrl:null,sourceUrl:root,promptChars:cfg.prompt.length,
    readbackConfirmed:true,observedAt:new Date().toISOString()};
}
