import {installPackagedPageSession} from '../../../../src/scripting/packaged/page-session.js';

const form = document.querySelector('form');
const editor = document.getElementById('prompt-textarea');
const conversation = document.getElementById('conversation');
const answer = '第一行：🙂\n\n第二行：完整结果。';
const draft = '原页草稿 A\n\n  保留两个空格';
const submitted = [];
let receivedPartial = false;
let listener;

document.execCommand('defaultParagraphSeparator', false, 'p');
const draftText = () => [...editor.children].map(line => line.textContent).join('\n');
if (location.pathname === '/source') {
  for (const [i, line] of draft.split('\n').entries()) {
    const paragraph = i === 0 ? editor.firstElementChild : editor.appendChild(document.createElement('p'));
    if (line) paragraph.textContent = line;
    else paragraph.append(document.createElement('br'));
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const prompt = draftText();
  submitted.push(prompt);
  history.pushState(null, '', '/c/16345678-1234-4321-8976-123456789012');
  const user = document.createElement('div');
  user.dataset.messageAuthorRole = 'user';
  user.dataset.messageId = 'fixture-user-01';
  user.textContent = prompt;
  const assistant = document.createElement('div');
  assistant.dataset.messageAuthorRole = 'assistant';
  assistant.dataset.messageId = 'fixture-assistant-01';
  assistant.dataset.isStreaming = 'true';
  const message = document.createElement('div');
  message.dataset.testid = 'message-content';
  message.textContent = '第一行：🙂';
  assistant.append(message);
  conversation.append(user, assistant);
  editor.innerHTML = '<p><br></p>';
  receivedPartial = true;
  setTimeout(() => {
    message.textContent = answer;
    delete assistant.dataset.isStreaming;
    const complete = document.createElement('div');
    complete.dataset.assistantMessageActions = '';
    assistant.append(complete);
  }, 1400);
});

const session = installPackagedPageSession({
  packageURLs: [],
  api: {runtime: {id: 'fixture-extension', onMessage: {
    addListener(value) { listener = value; },
    removeListener() { listener = undefined; },
  }}},
});

// This bridge only exists on the loopback fixture served by the Ego test.
window.fixture = {
  async dispatch(message) {
    const reply = await new Promise(resolve => listener(message, {id: 'fixture-extension'}, resolve));
    return {reply, pathname: location.pathname};
  },
  snapshot() {
    return {pathname: location.pathname, draft: draftText(), submitted, receivedPartial,
      answer: document.querySelector('[data-testid="message-content"]')?.innerText ?? null,
      streaming: Boolean(document.querySelector('[data-is-streaming="true"]')),
      activeSessions: session.snapshot().sessions, focused: document.hasFocus(), visibility: document.visibilityState};
  },
};
