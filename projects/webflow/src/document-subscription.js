import {WEBFLOW_TASK_INTENT_V2_PROTOCOL} from './task-intent-contract.js';

export const assistantTask = Object.freeze({
  consumerId: 'webflow', subscriptionId: 'assistant-task', revision: 1,
  subscription: Object.freeze({kind: 'command', site: 'https://chatgpt.com', adapter: 'chatgpt',
    event: 'assistant.reply.completed', protocol: WEBFLOW_TASK_INTENT_V2_PROTOCOL})
});
