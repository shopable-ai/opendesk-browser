import {createChatGPTTaskDiscovery} from '../../../src/native-agent/chatgpt-task-discovery.js';
import {assertNewWebFlowV2Intent} from '../../../src/native-agent/webflow-v2-entry.js';
import {chatGPTConversationRoute} from '../trusted/chatgpt-conversation-route.js';
import {WEBFLOW_TASK_INTENT_V2_PROTOCOL} from '../src/task-intent-contract.js';
import {previewTask} from '../src/task-intent-editor.js';

export const fence = json => '\x60\x60\x60opendesk-task\n' + json + '\n\x60\x60\x60';

export function checkBinding(intent) {
  if (intent.taskId !== 'chatgpt.conversation.create') throw new Error('测试绑定：未知脚本');
  if (intent.protocol !== WEBFLOW_TASK_INTENT_V2_PROTOCOL) throw new Error('测试校验：仅支持 V2');
  try {
    assertNewWebFlowV2Intent(intent);
  } catch (error) {
    throw new Error('测试校验：' + error.message);
  }
  if (Object.keys(intent.args).length !== 2 || intent.args.send !== false || intent.returnMode !== 'none') {
    throw new Error('测试校验：仅支持 prompt、send=false、returnMode=none');
  }
}

function render(answer, raw) {
  const doc = answer.ownerDocument;
  answer.replaceChildren();
  const lines = raw.split(/\r?\n/u);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^ {0,3}>/u.test(line)) {
      const quote = doc.createElement('blockquote');
      quote.textContent = line;
      answer.append(quote);
      continue;
    }
    const opening = /^ {0,3}(\x60{3,}|~{3,})/u.exec(line);
    if (!opening) {
      answer.append(line + '\n');
      continue;
    }
    // Consume other code examples whole, including any nested task fences.
    const start = i;
    while (++i < lines.length) {
      const closing = /^ {0,3}(\x60{3,}|~{3,})[ \t]*$/u.exec(lines[i]);
      if (closing?.[1].startsWith(opening[1])) break;
    }
    if (i === lines.length || !/^\x60{3}opendesk-task[ \t]*$/u.test(line)) {
      answer.append(lines.slice(start, i + 1).join('\n') + '\n');
      continue;
    }
    const pre = doc.createElement('pre');
    const code = doc.createElement('code');
    code.className = 'language-opendesk-task';
    code.textContent = lines.slice(start + 1, i).join('\n');
    pre.append(code);
    answer.append(pre);
  }
}

// Only a completed answer returned by the shared observer can reach this route.
function route({user, answer}, log) {
  const decision = chatGPTConversationRoute({userText: user.textContent, answerText: answer.textContent});
  if (decision !== 'task') throw new Error('路由停止：' + decision);
  const blocks = [...answer.querySelectorAll('pre code.language-opendesk-task')]
    .filter(code => !code.closest('blockquote,[hidden],[aria-hidden="true"],[data-opendesk-file-data]'));
  if (!blocks.length) throw new Error('发现停止：普通文本或引用');
  if (blocks.length !== 1) throw new Error('唯一性停止：多个任务围栏');
  log('路由：唯一 opendesk-task');
  const json = blocks[0].textContent;
  let parsed;
  try {
    parsed = previewTask(json, 'json');
  } catch {
    throw new Error('解析停止：V2 无效或重复键');
  }
  log('解析：V2 通过');
  checkBinding(parsed.intent);
  log('测试绑定预检：chatgpt.conversation.create');
  return json;
}

export function createSimulation(root, log, delay = 450) {
  const doc = root.ownerDocument;
  const discovery = createChatGPTTaskDiscovery({onStatus: ({stage}) => log('观察：' + stage)});
  const roles = role => [...root.querySelectorAll('[data-message-author-role="' + role + '"]')];
  const snapshot = () => {
    const assistants = roles('assistant');
    const busy = assistants.at(-1)?.dataset.state === 'streaming';
    return {ok: root.isConnected, route: 'c/isolated-test', users: roles('user'), assistants,
      draft: '生成测试任务', busy, idle: !busy, answerComplete: assistants.at(-1)?.dataset.state === 'complete'};
  };
  function message(role) {
    const node = doc.createElement('article');
    node.dataset.messageAuthorRole = role;
    node.dataset.messageId = crypto.randomUUID();
    root.append(node);
    return node;
  }
  let active = false;
  return async function simulate(raw, stream) {
    if (active || !discovery.witnessSubmission(snapshot())) throw new Error('提交见证失败');
    active = true;
    let observed;
    const observer = new doc.defaultView.MutationObserver(() => {
      const state = snapshot();
      log(state.busy ? 'DOM：生成中' : 'DOM：回复完成');
      const result = discovery.observe(state);
      if (result) observed = result;
    });
    observer.observe(root, {subtree: true, childList: true, attributes: true, characterData: true});
    try {
      const user = message('user');
      user.textContent = '生成测试任务';
      const answer = message('assistant');
      answer.dataset.talvtTurnState = answer.dataset.state = 'streaming';
      if (stream) {
        for (const part of [raw.slice(0, Math.floor(raw.length / 2)), fence('{"draft":true}')]) {
          render(answer, part);
          await new Promise(resolve => setTimeout(resolve, delay));
          if (observed) throw new Error('提前发现候选');
          log('流式改稿：候选 0');
        }
      }
      render(answer, raw);
      answer.dataset.talvtTurnState = answer.dataset.state = 'complete';
      await Promise.resolve();
      if (observed?.user !== user || observed.answer !== answer || !root.isConnected) throw new Error('缺少完整观察回执');
      return route(observed, log);
    } finally {
      observer.disconnect();
      active = false;
    }
  };
}
