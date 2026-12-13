// Source for the reviewed example. Only the fixed ISOLATED adapter runs the
// counter. The sandbox gets neither the observation nor a host callback.
export const replyCounterX = {
  format: 'opendesk.sidebar-tool.v2', id: 'reply-counter-x', version: '1.0.0',
  title: '回复计数示例 X',
  description: '在已授权的 https://chatgpt.com 页面监听本次提交后的回复完成事件。仅在当前文档内计数，停用即清除。',
  capabilities: [], requires: {browserSdk: '1.0.0'}, contributes: {contextMenus: []},
  initialData: {documentFact: {
    kind: 'fact', site: 'https://chatgpt.com', adapter: 'chatgpt',
    event: 'assistant.reply.completed', protocol: 'reply.completed.v1'
  }},
  html: '<p>计数仅保留在当前网页的隔离环境中。可在扩展管理中停用。</p>', css: '', js: 'void 0;'
};

export function createReplyCounter() {
  let count = 0;
  return {
    receive({event}) {
      if (event === replyCounterX.initialData.documentFact.event) count++;
    },
    count: () => count
  };
}
