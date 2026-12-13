import {defineUnlistedScript} from 'wxt/utils/define-unlisted-script';
import {startChatGPTSiteRuntime} from '../page-events/chatgpt-runtime.js';
import {watchDocumentSubscription} from '../page-events/document-subscriptions.js';
import {initChatGPTFixedBridgePage,claimChatGPTBridgeComposer,prepareChatGPTBridgeDraft} from '../../projects/webflow/trusted/chatgpt-bridge-page.js';
import {initChatGPTFileIntentPage} from '../../projects/webflow/trusted/chatgpt-file-intent-page.js';
import {initFixedSendQueue} from '../../projects/ai-send-queue/trusted/fixed-page.js';
import {initLocalAgentChatGPTPage} from '../native-agent/local-agent-page.js';
export default defineUnlistedScript(() => {
  const runtime=startChatGPTSiteRuntime({init:()=>initChatGPTFixedBridgePage({
    createConversationAdapter:initChatGPTFileIntentPage,watchSubscription:watchDocumentSubscription
  })});
  initFixedSendQueue();
  initLocalAgentChatGPTPage({claimComposer:claimChatGPTBridgeComposer,prepareDraft:prepareChatGPTBridgeDraft});
  return runtime;
});
