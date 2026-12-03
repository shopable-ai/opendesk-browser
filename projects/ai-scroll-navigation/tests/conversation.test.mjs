import test from 'node:test';
import assert from 'node:assert/strict';
import * as conversation from '../src/conversation.js';
import {findSiteConversation} from '../src/site-adapters.js';

const {findConversationScroller, jumpConversationTop, chooseConversationHeader,
  findHeaderAction} = conversation;

const rect = (width = 1000, top = 8, left = 0) =>
  ({width, height: 46, top, left, right: left + width, bottom: top + 46});
const win = {innerHeight: 900, innerWidth: 1200, getComputedStyle: node => node.style};

function header({width = 900, top = 8, editor = false, parent = null,
  position = 'static'} = {}) {
  const toolbar = element({tag: 'header', parent, top, position, height: 46});
  toolbar.getBoundingClientRect = () => rect(width, top);
  const editButton = element({tag: 'button', parent: toolbar, height: 34,
    attributes: editor ? {'aria-label': 'Open editor'} : {}});
  editButton.getBoundingClientRect = () => rect(34, top, 780);
  return toolbar;
}

test('multiple headers: prefer the unique header with Open editor', () => {
  const a = header({width: 1100});
  const b = header({width: 700, editor: true});
  const doc = {querySelectorAll: selector => selector === 'header' ? [a, b] : []};
  const main = {contains: () => true, getBoundingClientRect: () => rect(1200)};
  assert.equal(chooseConversationHeader(doc, win, main), b);
  assert.ok(findHeaderAction(b, win));
});

test('ambiguous Open editor headers fail closed, not duplicated', () => {
  const a = header({editor: true});
  const b = header({editor: true});
  const doc = {querySelectorAll: () => [a, b]};
  const main = {contains: () => true, getBoundingClientRect: () => rect(1200)};
  assert.equal(chooseConversationHeader(doc, win, main), null);
});

function element({tag = 'div', attributes = {}, parent = null, top = 100,
  height = 480, contentTop = null,
  scrollHeight = height, scrollTop = 0, scrollLeft = 0, clientTop = 0,
  overflowY = 'visible', position = 'static', connected = true} = {}) {
  const attrs = new Map(Object.entries(attributes));
  const node = {
    nodeType: 1, tagName: tag.toUpperCase(), isConnected: connected,
    parentElement: null, children: [], dataset: {},
    scrollHeight, clientHeight: height, clientTop, scrollTop, scrollLeft,
    style: {display: 'block', visibility: 'visible', overflowY, position,
      top: position === 'sticky' ? '0px' : 'auto'},
    calls: [],
    get ownerDocument() {
      return node.parentElement?.ownerDocument || node.document;
    },
    get childNodes() { return node.children; },
    get lastElementChild() { return node.children.at(-1) || null; },
    get id() { return node.getAttribute('id') || ''; },
    get nextElementSibling() {
      const siblings = node.parentElement?.children || [];
      return siblings[siblings.indexOf(node) + 1] || null;
    },
    get previousElementSibling() {
      const siblings = node.parentElement?.children || [];
      return siblings[siblings.indexOf(node) - 1] || null;
    },
    getAttribute: name => attrs.get(name) ?? null,
    hasAttribute: name => attrs.has(name),
    removeAttribute: name => attrs.delete(name),
    setAttribute: (name, value) => attrs.set(name, String(value)),
    matches(selector) {
      // The adapter uses simple tag/attribute selector lists, with no combinators.
      return selector.split(',').some(part => {
        const negated = [...part.matchAll(/:not\(([^()]*)\)/g)];
        if (negated.some(([, excluded]) => node.matches(excluded))) return false;
        const simple = part.replace(/:not\([^()]*\)/g, '').trim();
        if (simple === '*') return true;
        const classes = [...simple.matchAll(/\.([\w-]+)/g)];
        if (classes.some(([, value]) => !(node.getAttribute('class') || '').split(/\s+/).includes(value))) return false;
        const tagMatch = simple.match(/^[a-z][a-z0-9-]*/i);
        if (tagMatch && tagMatch[0].toUpperCase() !== node.tagName) return false;
        const attributes = [...simple.matchAll(/\[([\w-]+)(?:([\^$]?=)"([^"]*)")?\]/g)];
        const id = simple.match(/^#([a-z0-9_-]+)$/i)?.[1];
        if (id) return node.id === id;
        if (!tagMatch && !attributes.length && !classes.length) return false;
        return attributes.every(([, name, operator, value]) => {
          const actual = node.getAttribute(name);
          if (actual === null) return false;
          return !operator || (operator === '^=' ? actual.startsWith(value)
            : operator === '$=' ? actual.endsWith(value) : actual === value);
        });
      });
    },
    closest(selector) {
      for (let current = node; current; current = current.parentElement) {
        if (current.matches?.(selector)) return current;
      }
      return null;
    },
    contains(other) {
      for (let current = other; current; current = current.parentElement) {
        if (current === node) return true;
      }
      return false;
    },
    append(...children) {
      for (const child of children) {
        if (child.parentElement) {
          const siblings = child.parentElement.children;
          siblings.splice(siblings.indexOf(child), 1);
        }
        child.parentElement = node;
        const connect = item => {
          item.isConnected = node.isConnected;
          item.children.forEach(connect);
        };
        connect(child);
        node.children.push(child);
      }
    },
    before(other) {
      other.remove();
      other.parentElement = node.parentElement;
      other.isConnected = node.isConnected;
      const siblings = node.parentElement.children;
      siblings.splice(siblings.indexOf(node), 0, other);
    },
    remove() {
      if (node.parentElement) {
        const siblings = node.parentElement.children;
        siblings.splice(siblings.indexOf(node), 1);
      }
      node.parentElement = null;
      node.isConnected = false;
    },
    attachShadow: () => (node.shadowRoot = element({connected: node.isConnected})),
    querySelector: selector => node.querySelectorAll(selector)[0] || null,
    querySelectorAll(selector) {
      return node.children.flatMap(child => [
        ...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)
      ]);
    },
    getBoundingClientRect() {
      // Content moves with its scroller; fixed/sticky fixtures use a fixed top.
      const y = contentTop === null ? top :
        node.parentElement.getBoundingClientRect().top + node.parentElement.clientTop +
        contentTop - node.parentElement.scrollTop;
      return {...rect(1000, y), height, bottom: y + height};
    },
    scrollTo(options) {
      node.calls.push({...options});
      if (options.top !== undefined) node.scrollTop = options.top;
      if (options.left !== undefined) node.scrollLeft = options.left;
    }
  };
  parent?.append(node);
  return node;
}

function environment({rootHeight = 3200, rootTop = 1200, rootLeft = 41} = {}) {
  const root = element({tag: 'html', top: 0, height: 900, scrollHeight: rootHeight,
    scrollTop: rootTop, scrollLeft: rootLeft, overflowY: 'auto'});
  const body = element({tag: 'body', parent: root, height: 900});
  const doc = {body, documentElement: root, scrollingElement: root,
    createElement: tag => element({tag, connected: false}),
    createElementNS: (_namespace, tag) => doc.createElement(tag),
    querySelector: selector => doc.querySelectorAll(selector)[0] || null,
    querySelectorAll: selector => [
      ...(root.matches(selector) ? [root] : []), ...root.querySelectorAll(selector)
    ]};
  root.document = doc;
  const view = {
    innerHeight: 900, innerWidth: 1200,
    getComputedStyle: node => node.style,
    scrollTo: options => root.scrollTo(options)
  };
  return {root, doc, view};
}

test('DeepSeek pages use native speaker structure and reject an ambiguous message', () => {
  const {doc, view} = environment();
  const main = element({parent: doc.body});
  const add = (speaker, top) => {
    const user = speaker === 'user';
    const message = element({parent: main, top, attributes: {
      class: user ? 'ds-message d29f3d7d' : 'ds-message'
    }});
    const body = element({parent: message, attributes: {
      class: user ? 'fbb737a4' : 'ds-markdown ds-assistant-message-main-content'
    }});
    return {message, body};
  };
  const first = add('user', 0), reply = add('assistant', 100), second = add('user', 800);
  const binding = {main, scroller: doc.scrollingElement, selector: '.ds-message', site: 'deepseek'};
  const pageTargets = () => conversation.findConversationPages(binding, doc, view)?.pages.map(page => page.target);
  assert.deepEqual(pageTargets(), [first.message, second.message]);
  assert.equal(conversation.deepSeekMessage(reply.message).body, reply.body);
  element({parent: reply.message, attributes: {class: 'fbb737a4'}});
  assert.equal(conversation.deepSeekMessage(reply.message), null);
  assert.equal(pageTargets(), undefined);
});

test('DeepSeek selects the transcript scrollport inside a zero-height app wrapper', () => {
  const {doc, view} = environment();
  view.location = {href:'https://chat.deepseek.com/a/chat/s/1234-1234'};
  const root = element({parent:doc.body,height:0,attributes:{id:'root'}});
  const list = className => element({parent:root,overflowY:'auto',scrollHeight:2100,
    attributes:{class:className}});
  const addQuestion = parent => {
    const question = element({parent,attributes:{class:'ds-message d29f3d7d'}});
    element({parent:question,attributes:{class:'fbb737a4'}});
  };
  const transcript = list('ds-virtual-list ds-virtual-list--printable');
  addQuestion(transcript);
  addQuestion(list('ds-virtual-list'));
  const empty = list('ds-virtual-list ds-virtual-list--printable');
  assert.equal(findSiteConversation(doc,view)?.scroller,transcript);
  addQuestion(empty);
  assert.equal(findSiteConversation(doc,view),null);
});

function controlledEditors(count = 1) {
  const env = environment();
  const main = element({tag: 'main', parent: env.doc.body, overflowY: 'auto',
    scrollHeight: 2400, scrollTop: 940, scrollLeft: 63});
  const rows = Array.from({length: count}, (_, index) => {
    const turn = element({tag: 'article', parent: main, height: 1000,
      attributes: {'data-testid': `conversation-turn-${index + 1}`}});
    const toolbar = header({parent: turn, top: 100, position: 'sticky', editor: true});
    const target = element({tag: 'textarea', parent: turn, height: 180,
      scrollHeight: 1600, scrollTop: 500, scrollLeft: 27, overflowY: 'auto',
      attributes: {id: `long-editor-${index + 1}`}});
    const anchor = toolbar.querySelector('button');
    anchor.setAttribute('aria-controls', target.id);
    return {toolbar, anchor, target};
  });
  return {...env, main, rows};
}

function observerOwner() {
  let callback, options;
  const timers = [], disposals = [], listeners = new Map(), records = [];
  return {
    on(target, type, listener) {
      const events = listeners.get(target) || new Map();
      const handlers = events.get(type) || new Set();
      handlers.add(listener);events.set(type, handlers);listeners.set(target, events);
      return () => handlers.delete(listener);
    },
    click(target) {
      this.dispatch(target, 'click');
    },
    dispatch(target, type, fields = {}) {
      for (const listener of listeners.get(target)?.get(type) || [])
        listener({type, currentTarget: target, isTrusted: true, preventDefault() {}, stopPropagation() {}, ...fields});
    },
    onDispose(cleanup) { disposals.push(cleanup); },
    dispose() { disposals.forEach(cleanup => cleanup()); },
    observe(_target, listener, config) {
      callback = listener;
      options = config;
      return {disconnect() { callback = null; }, takeRecords: () => records.splice(0)};
    },
    setTimeout: callback => timers.push(callback),
    queue: record => records.push(record),
    emit(...batch) {
      callback?.(batch.filter(record => record.type === 'attributes' ? options.attributes &&
        (!options.attributeFilter || options.attributeFilter.includes(record.attributeName)) :
        record.type !== 'childList' || options.childList));
    },
    flush() { while (timers.length) timers.shift()(); }
  };
}

function region({contentTop = 760, scrollerTop = 100, clientTop = 0,
  scrollHeight = 2400, height = 480, scrollTop = 940, scrollLeft = 63} = {}) {
  const env = environment();
  const scroller = element({tag: 'main', parent: env.doc.body, top: scrollerTop,
    height, clientTop, scrollHeight, scrollTop, scrollLeft, overflowY: 'auto'});
  const target = element({parent: scroller, contentTop, height: 180,
    attributes: {'data-testid': 'conversation-turn-1'}});
  const main = scroller;
  return {...env, scroller, target, main,
    binding: {target, header: null, main, kind: 'region'}};
}

function assertScroll(node, top, left = 63) {
  assert.equal(node.scrollTop, top);
  assert.equal(node.scrollLeft, left, 'horizontal position must be preserved');
  assert.equal(node.calls.at(-1)?.top, top);
  assert.equal(node.calls.at(-1)?.behavior, 'instant');
}

test('conversation jump uses the first turn offset, not container top zero', () => {
  const {target, main, scroller, root, doc, view} = region();
  assert.equal(findConversationScroller(target, doc, view), scroller);
  assert.equal(jumpConversationTop(main, doc, view), true);
  assertScroll(scroller, 748);
  assert.equal(root.scrollTop, 1200);
  assert.deepEqual(root.calls, []);
});

test('region in the middle keeps its absolute content offset', () => {
  const {binding, scroller, root, doc, view} = region();
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(scroller, 748);
  assert.equal(root.scrollTop, 1200);
  assert.deepEqual(root.calls, []);
});

test('region jump defaults to kind region', () => {
  const {target, main, scroller, doc, view} = region();
  assert.equal(conversation.jumpRegionTop({target, header: null, main}, doc, view), true);
  assertScroll(scroller, 748);
});

test('reply jumps preserve context below a fixed toolbar in a clipped scrollport', () => {
  const {binding, target, scroller, root, doc, view} = region({scrollerTop: -30});
  binding.kind = 'reply';
  const clip = element({parent: doc.body, top: 30, height: 230, overflowY: 'hidden'});
  clip.append(scroller);
  view.visualViewport = {offsetTop: 42, offsetLeft: 0, width: 1200, height: 200};
  const toolbar = element({tag: 'header', parent: doc.body, top: 20, height: 66, position: 'fixed'});
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  const top = target.getBoundingClientRect().top;
  assert.ok(top >= toolbar.getBoundingClientRect().bottom + 20, 'context clears the overlay');
  assert.ok(top + 20 <= 242, 'the first line stays inside the visible viewport');
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assert.equal(target.getBoundingClientRect().top, top, 'the same click lands at the same place');
  assert.equal(scroller.scrollLeft, 63);
  assert.deepEqual(clip.calls, []);
  assert.deepEqual(root.calls, []);
});

test('first reply gives up unavailable context at the scroll origin', () => {
  const {binding, target, scroller, root, doc, view} = region({contentTop: 26});
  binding.kind = 'reply';
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(scroller, 0);
  assert.equal(target.getBoundingClientRect().top, scroller.getBoundingClientRect().top + 26);
  assert.deepEqual(root.calls, []);
});

test('ChatGPT reply bottom clears the overlapping thread composer without moving the outer page', () => {
  const {binding, target, scroller, root, doc, view} = region();
  binding.kind = 'reply';
  binding.answerRoot = target;
  const footer = element({parent: scroller, top: 468, height: 112, position: 'absolute'});
  const composer = element({tag: 'form', parent: footer, top: 474, height: 87,
    attributes: {'data-chatgpt-composer': '', 'data-composer-placement': 'thread'}});

  assert.equal(conversation.jumpRegionEnd(binding, doc, view), true);
  assertScroll(scroller, 578);
  assert.equal(target.getBoundingClientRect().bottom, composer.getBoundingClientRect().top - 12);
  assert.deepEqual(root.calls, []);

  delete binding.answerRoot;
  assert.equal(conversation.jumpRegionEnd(binding, doc, view), true);
  assertScroll(scroller, 472);
});

test('ChatGPT reply bottom also clears a fixed peer just above the composer', () => {
  const {binding, target, scroller, root, doc, view} = region();
  binding.kind = 'reply';
  binding.answerRoot = target;
  const footer = element({parent: scroller, top: 468, height: 112, position: 'absolute'});
  element({tag: 'form', parent: footer, top: 474, height: 87,
    attributes: {'data-chatgpt-composer': '', 'data-composer-placement': 'thread'}});
  const peer = element({parent: doc.documentElement, top: 422, height: 48, position: 'fixed'});
  // A fixed host can be pointer-transparent while its closed shadow isn't.
  peer.style.pointerEvents = 'none';
  assert.equal(conversation.jumpRegionEnd(binding, doc, view), true);
  assert.equal(target.getBoundingClientRect().bottom, peer.getBoundingClientRect().top - 12);
  peer.style.visibility = 'hidden';
  assert.equal(conversation.jumpRegionEnd(binding, doc, view), true);
  assertScroll(scroller, 578);
  assert.deepEqual(root.calls, []);
});

test('ChatGPT reply bottom clears the Dock when it appears after the first landing', () => {
  const {binding, target, scroller, root, doc, view} = region();
  binding.kind = 'reply';
  binding.answerRoot = target;
  const footer = element({parent: scroller, top: 468, height: 112, position: 'absolute'});
  element({tag: 'form', parent: footer, top: 474, height: 87,
    attributes: {'data-chatgpt-composer': '', 'data-composer-placement': 'thread'}});
  const dock = element({tag: 'nav', parent: doc.documentElement, top: 413, height: 58,
    position: 'fixed', attributes: {'data-opendesk-ai-scroll-navigation': 'dock'}});
  dock.style.visibility = 'hidden';
  const landings = [];

  assert.equal(conversation.jumpRegionEnd(binding, doc, view, () => {
    landings.push(target.getBoundingClientRect().bottom);
    dock.style.visibility = 'visible';
  }), true);
  assert.deepEqual(landings, [462]);
  assert.equal(target.getBoundingClientRect().bottom, 401);
  assert.equal(scroller.scrollLeft, 63);
  assert.deepEqual(root.calls, []);
});

test('ChatGPT reply bottom stays readable above a compact Dock separated from a tall composer', () => {
  const {binding, target, scroller, root, doc, view} = region();
  binding.kind = 'reply';
  binding.answerRoot = target;
  const footer = element({parent: scroller, top: 468, height: 112, position: 'absolute'});
  element({tag: 'form', parent: footer, top: 474, height: 87,
    attributes: {'data-chatgpt-composer': '', 'data-composer-placement': 'thread'}});
  const dock = element({parent: doc.documentElement, top: 321, height: 42, position: 'fixed',
    attributes: {'data-opendesk-ai-scroll-navigation': 'dock'}});

  assert.equal(conversation.jumpRegionEnd(binding, doc, view, () => {}), true);
  assert.equal(target.getBoundingClientRect().bottom, dock.getBoundingClientRect().top - 12);
  assert.equal(scroller.scrollLeft, 63);
  assert.deepEqual(root.calls, []);
});

test('Gemini reply bottom clears only the unique overlaid input in the current chat', () => {
  const {binding, target, scroller, root, doc, view} = region();
  const chat = element({tag: 'chat-window', parent: doc.body});
  chat.append(scroller);
  binding.main = chat;
  binding.kind = 'reply';
  function composer(parent, position = 'absolute') {
    const shell = element({tag: 'input-container', parent, top: 424, height: 156, position});
    const area = element({tag: 'input-area-v2', parent: shell, top: 448, height: 96});
    return element({parent: area, top: 456, height: 88,
      attributes: {class: 'text-input-field'}});
  }
  composer(element({tag: 'chat-window', parent: doc.body}));
  const field = composer(chat, 'static');
  assert.equal(conversation.jumpRegionEnd(binding, doc, view), true);
  assertScroll(scroller, 472, 63);

  field.closest('input-container').style.position = 'absolute';
  assert.equal(conversation.jumpRegionEnd(binding, doc, view), true);
  assertScroll(scroller, 596, 63);
  assert.equal(target.getBoundingClientRect().bottom, field.getBoundingClientRect().top - 12);
  assert.deepEqual(root.calls, []);

  // The dock's host is transparent to clicks, but its shadow buttons aren't.
  const dock = element({tag: 'nav', parent: doc.documentElement, top: 426, height: 42,
    position: 'fixed', attributes: {'data-opendesk-ai-scroll-navigation': 'dock'}});
  dock.style.pointerEvents = 'none';
  assert.equal(conversation.jumpRegionEnd(binding, doc, view), true);
  assert.equal(target.getBoundingClientRect().bottom, dock.getBoundingClientRect().top - 12);

  dock.style.position = 'static';
  composer(chat);
  assert.equal(conversation.jumpRegionEnd(binding, doc, view), true);
  assertScroll(scroller, 472, 63);
});

test('a fully obstructed reply scrollport keeps the previous reading position', () => {
  const {binding, scroller, root, doc, view} = region();
  binding.kind = 'reply';
  element({tag: 'header', parent: doc.body, top: 100, height: 470, position: 'fixed'});
  assert.equal(conversation.jumpRegionTop(binding, doc, view), false);
  assertScroll(scroller, 940);
  assert.deepEqual(root.calls, []);
});

for (const position of ['sticky', 'fixed']) {
  test(`${position} header only supplies occlusion, never the target coordinate`, () => {
    const {binding, scroller, doc, view} = region();
    binding.header = element({parent: scroller, top: 100, height: 46, position});
    assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
    assertScroll(scroller, 702);
    assert.equal(binding.header.getBoundingClientRect().top, 100);
    assert.equal(binding.target.getBoundingClientRect().top, 158);
  });
}

test('static header contributes no sticky occlusion', () => {
  const {binding, scroller, doc, view} = region();
  binding.header = element({parent: scroller, top: 100, height: 46});
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(scroller, 748);
});

test('sticky header below the actual landing point contributes no predicted occlusion', () => {
  const {binding, scroller, doc, view} = region();
  binding.header = element({tag: 'header', parent: scroller, contentTop: 1100,
    height: 46, position: 'sticky'});
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(scroller, 748);
  assert.ok(binding.header.getBoundingClientRect().top > scroller.getBoundingClientRect().top);
  assert.ok(scroller.calls.length <= 2, 'at most one bounded landing correction');
});

test('later sticky unpins at the content start and repeated clicks keep the same landing', () => {
  const {binding, scroller, doc, view} = region();
  binding.header = element({tag: 'header', parent: scroller, height: 46, position: 'sticky'});
  binding.header.getBoundingClientRect = () =>
    rect(1000, Math.max(100, 100 + 900 - scroller.scrollTop));
  assert.equal(binding.header.getBoundingClientRect().top, 100, 'initially pinned at the old reading position');
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(scroller, 748);
  assert.equal(binding.header.getBoundingClientRect().top, 252, 'unpinned at the content start');
  const landing = binding.target.getBoundingClientRect();
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(scroller, 748);
  assert.deepEqual(binding.target.getBoundingClientRect(), landing);
});

test('header in a parallel column does not obstruct the target inside the same scrollport', () => {
  const {binding, target, scroller, doc, view} = region();
  const contentRect = target.getBoundingClientRect;
  target.getBoundingClientRect = () => ({...contentRect(), left: 40, right: 400, width: 360});
  binding.header = element({tag: 'header', parent: scroller, height: 46, position: 'sticky'});
  binding.header.getBoundingClientRect = () => rect(300, 100, 600);
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(scroller, 748);
  assert.equal(target.getBoundingClientRect().top, 112);
});

test('sticky with an eight-pixel inset covering the first line gets one bounded correction', () => {
  const {binding, target, scroller, doc, view} = region();
  target.style.lineHeight = '20px';
  binding.header = element({tag: 'header', parent: scroller, top: 108,
    height: 46, position: 'sticky'});
  binding.header.style.top = '8px';
  // The canonical first line at y=112..132 overlaps the real bar at y=108..154.
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(scroller, 694);
  assert.equal(target.getBoundingClientRect().top, binding.header.getBoundingClientRect().bottom + 12);
  assert.ok(scroller.calls.length <= 2, 'at most one bounded landing correction');
});

test('fixed header covering the entire scrollport returns false without moving other containers', () => {
  const {binding, scroller: outer, root, doc, view} = region();
  const inner = element({parent: outer, top: 100, height: 480, scrollHeight: 2400,
    scrollTop: 940, scrollLeft: 29, overflowY: 'auto'});
  binding.target = element({parent: inner, contentTop: 760, height: 180});
  binding.header = element({tag: 'header', parent: outer, top: 100,
    height: 480, position: 'fixed'});
  assert.equal(conversation.jumpRegionTop(binding, doc, view), false);
  assert.ok(inner.calls.length <= 2, 'at most two synchronous scrolls');
  assert.ok(inner.calls.every(call => call.behavior === 'instant'));
  assert.equal(inner.scrollLeft, 29);
  assert.equal(outer.scrollTop, 940);
  assert.equal(root.scrollTop, 1200);
  assert.deepEqual(outer.calls, []);
  assert.deepEqual(root.calls, []);
});

test('scroller border clientTop is subtracted from the target viewport rect', () => {
  const {binding, scroller, doc, view} = region({clientTop: 7});
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(scroller, 748);
});

test('nested region scrolls the nearest eligible container only', () => {
  const {binding, scroller: outer, root, doc, view} = region();
  const inner = element({parent: outer, top: 200, height: 240,
    scrollHeight: 1400, scrollTop: 500, scrollLeft: 29, overflowY: 'auto'});
  binding.target = element({parent: inner, contentTop: 430});
  assert.equal(findConversationScroller(binding.target, doc, view), inner);
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(inner, 418, 29);
  assert.equal(outer.scrollTop, 940);
  assert.deepEqual(outer.calls, []);
  assert.deepEqual(root.calls, []);
});

for (const overflowY of ['auto', 'scroll', 'overlay']) {
  test(`nearest overflow ${overflowY} is eligible even at scrollTop zero`, () => {
    const {target, scroller, doc, view} = region({scrollTop: 0});
    scroller.style.overflowY = overflowY;
    assert.equal(findConversationScroller(target, doc, view), scroller);
  });
}

for (const overflowY of ['visible', 'hidden', 'clip']) {
  test(`overflow ${overflowY} with nonzero scrollTop cannot steal the scroll target`, () => {
    const {binding, target, scroller, doc, view} = region();
    const wrapper = element({parent: scroller, scrollHeight: 1800,
      scrollTop: 300, overflowY});
    wrapper.append(target);
    assert.equal(findConversationScroller(target, doc, view), scroller);
    assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
    assert.deepEqual(wrapper.calls, []);
    assert.equal(wrapper.scrollTop, 300);
  });
}

test('includeSelf opts into the target scroller without changing the default', () => {
  const {target, scroller, doc, view} = region();
  Object.assign(target, {scrollHeight: 1600, clientHeight: 180, scrollTop: 500});
  target.style.overflowY = 'auto';
  assert.equal(findConversationScroller(target, doc, view), scroller);
  assert.equal(findConversationScroller(target, doc, view, {includeSelf: true}), target);
});

test('editor scrolls its own content to zero and leaves outer containers alone', () => {
  const {binding, target, scroller, root, doc, view} = region();
  binding.kind = 'editor';
  Object.assign(target, {scrollHeight: 1600, clientHeight: 180,
    scrollTop: 500, scrollLeft: 27});
  target.style.overflowY = 'auto';
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(target, 0, 27);
  assert.equal(scroller.scrollTop, 940);
  assert.deepEqual(scroller.calls, []);
  assert.deepEqual(root.calls, []);
});

test('editor without its own scroll range returns false instead of scrolling a parent', () => {
  const {binding, target, scroller, root, doc, view} = region();
  binding.kind = 'editor';
  target.style.overflowY = 'auto';
  assert.equal(conversation.jumpRegionTop(binding, doc, view), false);
  assert.deepEqual(target.calls, []);
  assert.deepEqual(scroller.calls, []);
  assert.deepEqual(root.calls, []);
});

for (const overflowY of ['visible', 'hidden']) {
  test(`editor overflow ${overflowY} with a range neither mounts nor scrolls a parent`, t => {
    const {doc, view, root, main, rows: [{toolbar, anchor, target}]} = controlledEditors();
    target.style.overflowY = overflowY;
    assert.ok(target.scrollHeight > target.clientHeight);
    assert.equal(toolbar.querySelector('button[aria-controls]'), anchor);
    assert.deepEqual(conversation.findRegionBindings(doc, view), []);
    const session = conversation.installJumpToTop({doc, win: view, owner: observerOwner()});
    t.after(() => session.dispose());
    assert.equal(session.isMounted(), false);
    assert.ok(!toolbar.querySelector('[data-opendesk-chatgpt-jump-top]'));
    assert.equal(conversation.jumpRegionTop({target, header: toolbar, main, kind: 'editor'}, doc, view), false);
    assert.equal(target.scrollTop, 500);
    assert.equal(main.scrollTop, 940);
    assert.equal(root.scrollTop, 1200);
    assert.deepEqual(target.calls, []);
    assert.deepEqual(main.calls, []);
    assert.deepEqual(root.calls, []);
  });
}

test('no scroll range returns false without a scroll operation', () => {
  const {binding, target, scroller, root, doc, view} = region({scrollHeight: 480, scrollTop: 0});
  root.scrollHeight = root.clientHeight;
  root.scrollTop = 0;
  assert.equal(findConversationScroller(target, doc, view), scroller);
  assert.equal(conversation.jumpRegionTop(binding, doc, view), false);
  assert.equal(jumpConversationTop(binding.main, doc, view), false);
  assert.deepEqual(scroller.calls, []);
  assert.deepEqual(root.calls, []);
});

test('empty inner overflow remains a boundary instead of scrolling a parent with range', () => {
  const {binding, target, scroller, root, doc, view} = region();
  const inner = element({parent: scroller, height: 240, scrollHeight: 240, overflowY: 'auto'});
  inner.append(target);
  assert.equal(findConversationScroller(target, doc, view), inner);
  assert.equal(conversation.jumpRegionTop(binding, doc, view), false);
  assert.equal(jumpConversationTop(binding.main, doc, view), false);
  assert.deepEqual(inner.calls, []);
  assert.deepEqual(scroller.calls, []);
  assert.deepEqual(root.calls, []);
  assert.equal(scroller.scrollTop, 940);
  assert.equal(root.scrollTop, 1200);
});

test('detached target returns false without scrolling connected ancestors', () => {
  const {binding, target, scroller, root, doc, view} = region();
  target.isConnected = false;
  assert.equal(conversation.jumpRegionTop(binding, doc, view), false);
  assert.equal(jumpConversationTop(binding.main, doc, view), false);
  assert.deepEqual(scroller.calls, []);
  assert.deepEqual(root.calls, []);
});

for (const [contentTop, expected] of [[5, 0], [2600, 1920]]) {
  test(`absolute offset ${contentTop} is clamped to scroll range at ${expected}`, () => {
    const {binding, scroller, doc, view} = region({contentTop});
    assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
    assertScroll(scroller, expected);
  });
}

test('document scrolling preserves horizontal position and uses target geometry', () => {
  const {root, doc, view} = environment();
  const target = element({parent: root, contentTop: 1700});
  const main = root;
  assert.equal(conversation.jumpRegionTop({target, header: null, main}, doc, view), true);
  assertScroll(root, 1688, 41);
});

test('repeated region jumps are idempotent as the target rect moves with scrolling', () => {
  const {binding, target, scroller, doc, view} = region({clientTop: 7});
  binding.header = element({parent: scroller, top: 107, height: 46, position: 'sticky'});
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  const firstTop = scroller.scrollTop;
  const firstRect = target.getBoundingClientRect();
  assert.ok(firstTop > 0, 'this region starts below the container origin');
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assert.equal(scroller.scrollTop, firstTop);
  assert.deepEqual(target.getBoundingClientRect(), firstRect);
  assert.equal(scroller.scrollLeft, 63);
  assert.ok(scroller.calls.every(call => call.behavior === 'instant'));
});

test('region bindings retain a content target distinct from the sticky header', () => {
  const {doc, view} = environment();
  const main = element({tag: 'main', parent: doc.body, overflowY: 'auto',
    scrollHeight: 3000, scrollTop: 600, scrollLeft: 63});
  const turn = element({tag: 'article', parent: main, contentTop: 650, height: 1000,
    attributes: {'data-testid': 'conversation-turn-1'}});
  const toolbar = header({parent: turn, top: 100, position: 'sticky', editor: true});
  const target = element({tag: 'pre', parent: turn, contentTop: 60, height: 800,
    attributes: {id: 'long-local-content'}});
  const anchor = toolbar.querySelector('button[aria-label="Open editor"]');
  assert.equal(toolbar.querySelector('button[aria-controls]'), null);
  const query = doc.querySelectorAll;
  let scans = 0;
  doc.querySelectorAll = selector => {
    if (selector === '[id]') scans++;
    return query(selector);
  };
  const bindings = conversation.findRegionBindings(doc, view);
  assert.equal(scans, 0, 'without controls, local discovery must not scan document IDs');
  assert.deepEqual(bindings, [{header: toolbar, anchor, target, main, kind: 'region'}]);
  const [binding] = bindings;
  assert.equal(binding.anchor, findHeaderAction(toolbar, view));
  assert.notEqual(binding.target, toolbar, 'sticky visual position is not content position');
  assert.equal(conversation.jumpRegionTop(binding, doc, view), true);
  assertScroll(main, 652);
});

test('region bindings resolve an explicitly controlled editor and scroll only its content', () => {
  const {doc, view, root, main, rows: [{toolbar, anchor, target}]} = controlledEditors();
  const bindings = conversation.findRegionBindings(doc, view);
  assert.deepEqual(bindings, [{header: toolbar, anchor, target, main, kind: 'editor'}]);
  assert.equal(conversation.jumpRegionTop(bindings[0], doc, view), true);
  assertScroll(target, 0, 27);
  assert.equal(main.scrollTop, 940);
  assert.deepEqual(main.calls, []);
  assert.deepEqual(root.calls, []);
});

test('short writing blocks and separate code controls do not replace whole-reply navigation', () => {
  const {doc,view}=environment();
  const main=element({tag:'main',parent:doc.body,overflowY:'auto',height:720,scrollHeight:3500});
  const turn=element({tag:'article',parent:main,height:1500,attributes:{'data-testid':'conversation-turn-1'}});
  const reply=element({parent:turn,height:1400,attributes:{'data-content-search-unit-key':'one:assistant'}});
  const body=element({parent:reply,height:1400,attributes:{'data-conversation-role':'assistant'}});
  element({parent:body,height:100,attributes:{'data-client-defined-widget':'writing_block'}});
  const codeHeader=header({parent:body});
  codeHeader.querySelector('button').setAttribute('aria-controls','code');
  const code=element({tag:'pre',parent:body,height:620,attributes:{id:'code'}});
  const targets=()=>conversation.findRegionBindings(doc,view).map(({target})=>target);
  assert.deepEqual(targets(),[code,reply]);
  const extra=element({parent:turn,height:850,attributes:{'data-message-author-role':'assistant'}});
  assert.deepEqual(targets(),[code],'ambiguous turn does not gain whole-reply controls');
  extra.remove();
  element({parent:turn,height:48,attributes:{class:'turn-action-controls'}});
  assert.deepEqual(targets(),[code],'unverified native footer does not gain duplicate controls');
});

test('a finished native writing widget supports both toolbar layouts and requires a shared transcript scroller', () => {
  const {doc, view} = environment();
  const main = element({tag: 'main', parent: doc.body, overflowY: 'auto', height: 730, scrollHeight: 4000});
  const reply = element({parent: main, height: 2500, attributes: {'data-content-search-unit-key': 'b:assistant'}});
  const widget = element({parent: reply, height: 2500, attributes: {'data-client-defined-widget': 'writing_block'}});
  const toolbar = header({parent: widget, position: 'sticky', editor: true});
  const anchor = toolbar.querySelector('button');
  anchor.setAttribute('aria-label', '打开编辑器');
  const wrap = element({parent: widget, height: 2400});
  const editor = element({parent: wrap, height: 2400, attributes: {contenteditable: 'true', role: 'textbox'}});
  const bindings = () => conversation.findRegionBindings(doc, view);
  const initial = bindings();
  assert.equal(initial.length, 1);
  assert.ok(initial[0].target === widget && initial[0].header === toolbar && initial[0].anchor === anchor);
  assert.equal(initial[0].writing, true);

  const surface = element({parent: widget, height: 2460, overflowY: 'clip',
    attributes: {'data-testid': 'chatgpt-writing-block'}});
  const content = element({parent: surface, height: 2460});
  content.append(toolbar, wrap);
  header({parent: editor, editor: true});
  const nested = bindings();
  assert.equal(nested.length, 1, 'the wrapped native toolbar should get one control group');
  assert.ok(nested[0].target === widget && nested[0].header === toolbar && nested[0].anchor === anchor);
  surface.removeAttribute('data-testid');
  assert.equal(bindings()[0]?.header, toolbar, 'wrapping containers need no identifying attribute');
  const duplicate = header({parent: content, editor: true});
  assert.equal(bindings().length, 0, 'ambiguous native toolbars should not get navigation');
  duplicate.remove();

  wrap.style.overflowY = 'auto';
  assert.equal(bindings().length, 0, 'the outer controls must not capture an independent editing scroller');
  wrap.style.overflowY = 'visible';
  editor.scrollHeight = editor.clientHeight + 100;
  assert.equal(bindings().length, 0, 'an overflowing editor is not the natural-height transcript body');
});

test('explicit writing editor controls stay local and work with fixed reply navigation off', t => {
  const {doc, view, main, root, rows: [{toolbar, target, anchor}]} = controlledEditors();
  view.location = {pathname: '/c/writing'};
  view.navigation = {};
  const turn = toolbar.parentElement;
  turn.setAttribute('data-content-search-unit-key', 'one:assistant');
  const widget = element({parent: turn, height: 1000, attributes: {'data-client-defined-widget': 'writing_block'}});
  target.tagName = 'DIV';
  target.setAttribute('contenteditable', 'true');
  target.setAttribute('role', 'textbox');
  widget.append(toolbar, target);
  anchor.setAttribute('aria-label', '打开编辑器');
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win: view, owner, pinReplies: true,
    resolveNavigation: () => ({pinReplyNavigation: false}), regionDirections: {top: true, bottom: true}});
  t.after(() => session.dispose());
  const bindings = conversation.findRegionBindings(doc, view);
  assert.equal(bindings.length, 1);
  assert.equal(bindings[0].kind, 'editor');
  assert.ok(bindings[0].target === target);
  const host = toolbar.querySelector('[data-opendesk-ai-scroll-navigation="reply"]');
  const [top, bottom] = host.shadowRoot.querySelectorAll('button');
  owner.click(top);
  assertScroll(target, 0, 27);
  owner.click(bottom);
  assertScroll(target, 1420, 27);
  assert.equal(main.scrollTop, 940);
  assert.deepEqual(main.calls, []);
  assert.deepEqual(root.calls, []);
  assert.equal(doc.querySelector('[data-opendesk-ai-scroll-navigation="reply-fixed"]'), null);
  view.location.pathname = '/c/other';
  owner.dispatch(view.navigation, 'currententrychange');
  owner.flush();
  assert.ok(target.isConnected && !host.isConnected, 'old local editor controls also retire');
  const calls = target.calls.length;
  owner.click(top);
  assert.equal(target.calls.length, calls);
});

test('a route change retires old reply controls until the delayed transcript is replaced', t => {
  const {doc, view} = environment();
  const main = element({tag: 'main', parent: doc.body, overflowY: 'auto', height: 730,
    scrollTop: 500, scrollHeight: 4000});
  const addReply = key => {
    const target = element({parent: main, contentTop: 20, height: 2300,
      attributes: {'data-content-search-unit-key': key + ':assistant'}});
    element({parent: target, height: 2200, attributes: {'data-conversation-role': 'assistant'}});
    return target;
  };
  const old = addReply('old');
  const streaming = addReply('unfinished');
  streaming.setAttribute('data-is-streaming', 'true');
  doc.documentElement.lang = 'en';
  doc.createElement = tag => element({tag, connected: false, top: -80, height: 24});
  doc.elementFromPoint = () => main;
  view.location = {pathname: '/c/first'};
  view.navigation = {};
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win: view, owner, pinReplies: true,
    resolveNavigation: () => ({pinReplyNavigation: true}), regionDirections: {top: true, bottom: true}});
  t.after(() => session.dispose());
  const fixed = () => doc.querySelector('[data-opendesk-ai-scroll-navigation="reply-fixed"]');
  const inline = () => doc.querySelector('[data-opendesk-ai-scroll-navigation="reply"]');
  assert.ok(fixed() && inline());
  const oldButton = inline().shadowRoot.querySelector('button');
  view.location.pathname = '/c/second';
  owner.dispatch(view.navigation, 'navigatesuccess');
  assert.ok(!fixed() && !inline(), 'remove both controls before the delayed refresh');
  owner.click(oldButton);
  assert.deepEqual(main.calls, []);
  owner.flush();
  assert.ok(old.isConnected && !fixed() && !inline(), 'do not reclaim the old reply under the new URL');
  old.setAttribute('data-content-search-unit-key', 'rewritten:assistant');
  streaming.setAttribute('data-is-streaming', 'false');
  session.refresh();
  assert.ok(!fixed() && !inline(), 'rewritten and newly complete old turns stay unbound');
  const wrapper = element({parent: main, height: 2300, attributes: {'data-turn-id': 'replacement-wrapper'}});
  wrapper.append(old);
  owner.emit({type:'childList', target:main, removedNodes:[], addedNodes:[wrapper]});
  owner.flush();
  assert.ok(old.isConnected && !fixed() && !inline(), 'a new native wrapper cannot reclaim an old reply');
  const next = addReply('new');
  owner.emit({type:'childList', target:main, removedNodes:[], addedNodes:[next]});
  owner.flush();
  assert.ok(fixed() && inline()?.nextElementSibling === next, 'new reply mounts without a manual run');
});

function routedReplies(t, roleMain = false) {
  const {doc,view} = environment();
  const main = element({tag:roleMain?'div':'main', attributes:roleMain?{role:'main'}:{},
    parent:doc.body, overflowY:'auto', height:730,
    scrollTop:500, scrollHeight:4000});
  doc.documentElement.lang = 'en';
  doc.createElement = tag => element({tag, connected:false, top:-80, height:24});
  doc.elementFromPoint = () => main;
  view.location = {pathname:'/c/a'};
  view.navigation = {};
  view.requestAnimationFrame = () => 1;
  view.cancelAnimationFrame = () => {};
  const owner = observerOwner();
  const navigate = id => {
    view.location.pathname = '/c/' + id;
    owner.dispatch(view.navigation, 'currententrychange', {navigationType:'push'});
  };
  const shell = (key, parent = main) => element({parent, contentTop:20, height:2300,
    attributes:{'data-content-search-unit-key':key + ':assistant'}});
  const body = parent => element({parent, height:2200, attributes:{'data-conversation-role':'assistant'}});
  const initial = shell('a'), originalBody = body(initial);
  const start = () => {
    const session = conversation.installJumpToTop({doc, win:view, owner, pinReplies:true,
      resolveNavigation:() => ({pinReplyNavigation:true}), regionDirections:{top:true,bottom:true}});
    t.after(() => session.dispose());
  };
  const host = (kind = 'reply') => doc.querySelector('[data-opendesk-ai-scroll-navigation="' + kind + '"]');
  const added = (parent,node) => ({type:'childList', target:parent, removedNodes:[], addedNodes:[node]});
  return {doc, view, main, owner, navigate, shell, body, initial, originalBody, start, host, added};
}

for (const timing of ['separately','in a batch','at route change']) {
  test('late reply marker cannot rebrand a body from the previous conversation: ' + timing, t => {
    const {main,owner,navigate,shell,body,initial,start,host,added} = routedReplies(t);
    const mark = (target,attributeName,oldValue) => ({type:'attributes',target,attributeName,oldValue,
      removedNodes:[],addedNodes:[]});
    start();
    initial.remove();
    const old = shell('old'), stale = element({parent:old,height:2200});
    old.setAttribute('data-is-streaming','true');
    const extra = added(old,element({parent:old}));
    if (timing === 'at route change') [added(main,old),extra].forEach(owner.queue);
    else if (timing === 'in a batch') owner.emit(added(main,old),extra);
    else {owner.emit(added(main,old));owner.emit(extra);}
    navigate('next');
    stale.setAttribute('data-conversation-role','assistant');
    old.setAttribute('data-is-streaming','false');
    owner.emit(mark(stale,'data-conversation-role',null),mark(old,'data-is-streaming','true'));
    owner.flush();
    assert.ok(!host() && !host('reply-fixed'), 'the old body did not become fresh by changing its role');
    stale.remove();
    owner.emit(added(old,body(old)));
    owner.flush();
    assert.equal(host()?.nextElementSibling,old);
    owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
    assert.ok(main.scrollTop < 500, 'a truly new body in the reused shell still works');
  });

  test('late reply markers cannot carry a previous home visit into a new draft: ' + timing, t => {
    const {main,view,owner,navigate,shell,initial,start,host,added} = routedReplies(t);
    const route = (pathname,navigationType) => {
      view.location.pathname = pathname;
      owner.dispatch(view.navigation,'currententrychange',{navigationType});
    };
    const user = key => element({parent:main,attributes:{'data-content-search-unit-key':key + ':user'}});
    const content = parent => element({parent,height:2200});
    const remove = node => {
      node.remove();
      owner.emit({type:'childList',target:main,addedNodes:[],removedNodes:[node]});
    };
    const brand = (root,body,key) => {
      root.setAttribute('data-content-search-unit-key',key+':assistant');
      body.setAttribute('data-conversation-role','assistant');
      return [[root,'data-content-search-unit-key'],[body,'data-conversation-role']]
        .map(([target,attributeName])=>({type:'attributes',target,attributeName,oldValue:null,addedNodes:[],removedNodes:[]}));
    };
    initial.remove();
    view.location.pathname = '/';
    start();
    const a = user('a');
    owner.emit(added(main,a));
    const old = shell('old'), oldText = content(old);
    old.removeAttribute('data-content-search-unit-key');
    owner.emit(added(main,old));
    remove(old);remove(a);
    navigate('away');
    route('/','push');
    main.append(old);
    const insertOld = added(main,old);
    if (timing === 'separately') owner.emit(insertOld);
    const marks = brand(old,oldText,'old');
    const b = user('b');
    if (timing === 'separately') {owner.emit(...marks);owner.emit(added(main,b));}
    else if (timing === 'in a batch') owner.emit(insertOld,...marks,added(main,b));
    else [insertOld,...marks,added(main,b)].forEach(owner.queue);
    const fresh = shell('new'), newText = content(fresh);
    fresh.removeAttribute('data-content-search-unit-key');
    if (timing === 'at route change') owner.queue(added(main,fresh));
    else owner.emit(added(main,fresh));
    route('/c/new','replace');
    owner.flush();
    assert.ok(!host() && !host('reply-fixed'), 'the previous draft is retired');
    // A body known to be born with the current draft can receive its markers after replace.
    owner.emit(...brand(fresh,newText,'new'));
    owner.flush();
    assert.equal(host()?.nextElementSibling,fresh);
    owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
    assert.ok(main.scrollTop < 500, 'the current draft still mounts and responds');
  });
}

for (const timing of ['separately','in a batch','at route change']) for (const movement of [
  'rewrapped first body', 'rewrapped earlier body', 'detached first shell', 'detached earlier shell',
  'filled first shell while detached', 'filled earlier shell while detached',
  'filled first shell inside a detached wrapper', 'filled earlier shell inside a detached wrapper'
]) test('homepage reply provenance: ' + movement + ', ' + timing, t => {
  const {main,view,owner,shell,initial,start,host,added} = routedReplies(t);
  initial.remove();
  view.location.pathname = '/';
  start();
  const earlier = movement.includes('earlier');
  const rewrap = movement.includes('rewrapped');
  const filled = movement.startsWith('filled');
  const reply = shell('first');
  reply.removeAttribute('data-content-search-unit-key');
  let content = filled ? null : element({parent:reply,height:2200});
  const user = element({parent:main,attributes:{'data-content-search-unit-key':'draft:user'}});
  user.remove();
  reply.remove();
  const insert = added(main,reply), draft = added(main,user);
  const sequence = [];
  const deliver = record => timing === 'separately' ? owner.emit(record) : sequence.push(record);
  for (const record of earlier ? [insert,draft] : [draft,insert]) {
    main.append(record.addedNodes[0]);
    deliver(record);
  }
  const remove = (parent,node) => {
    node.remove();
    return {type:'childList',target:parent,addedNodes:[],removedNodes:[node]};
  };
  deliver(rewrap ? remove(reply,content) : remove(main,reply));
  if (movement.includes('detached wrapper')) element().append(reply);
  if (filled) {
    content = element({parent:reply,height:2200});
    deliver(added(reply,content));
  }
  if (rewrap) {
    const wrapper = element({parent:reply});
    deliver(added(reply,wrapper));
    wrapper.append(content);
    deliver(added(wrapper,content));
  }
  if (timing === 'in a batch') owner.emit(...sequence);
  else if (timing === 'at route change') sequence.forEach(owner.queue);
  view.location.pathname = '/c/first';
  owner.dispatch(view.navigation,'currententrychange',{navigationType:'replace'});
  if (!rewrap) main.append(reply);
  const mark = (target,attributeName,value) => {
    target.setAttribute(attributeName,value);
    return {type:'attributes',target,attributeName,oldValue:null,addedNodes:[],removedNodes:[]};
  };
  owner.emit(...(!rewrap ? [added(main,reply)] : []),
    mark(reply,'data-content-search-unit-key','first:assistant'),
    mark(content,'data-conversation-role','assistant'));
  owner.flush();
  if (earlier) assert.ok(!host() && !host('reply-fixed'));
  else {
    assert.equal(host()?.nextElementSibling,reply);
    owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
    assert.ok(main.scrollTop < 500);
  }
});

for (const delivery of ['observer before next route','queued at next route']) {
  test('rapid A → B → C ignores a retained B reply: ' + delivery, t => {
    const {main,owner,navigate,shell,body,initial,start,host,added} = routedReplies(t);
    start();
    assert.ok(host('reply-fixed'));
    navigate('b');
    initial.remove();
    const b = shell('b');
    body(b);
    const record = added(main,b);
    if (delivery.startsWith('queued')) owner.queue(record);
    else owner.emit(record);
    navigate('c');
    owner.flush();
    assert.ok(b.isConnected && !host() && !host('reply-fixed'), 'neither control can scroll to B');
    const c = shell('c');
    body(c);
    owner.emit(added(main,c));
    owner.flush();
    assert.equal(host()?.nextElementSibling,c);
    owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
    assert.equal(main.calls.length,1);
  });
}

test('a queued reply in a second visible transcript cannot move from B to C', t => {
  const {doc,main,owner,navigate,shell,body,start,host,added} = routedReplies(t);
  start();
  navigate('b');
  const other = element({tag:'main', parent:doc.body, overflowY:'auto', height:730,
    scrollTop:500, scrollHeight:4000});
  const fromB = shell('b',other);
  body(fromB);
  owner.queue(added(doc.body,other));
  navigate('c');
  main.setAttribute('hidden','');
  owner.flush();
  assert.ok(fromB.isConnected && !host() && !host('reply-fixed'));
  const fromC = shell('c',other);
  body(fromC);
  owner.emit(added(other,fromC));
  owner.flush();
  assert.ok(host()?.nextElementSibling === fromC);
});

test('all starting transcripts are owned by the initial route during a visible overlap', t => {
  const {doc,main,owner,navigate,shell,body,start,host,added} = routedReplies(t);
  const other = element({tag:'main', parent:doc.body, overflowY:'auto', height:730,
    scrollTop:500, scrollHeight:4000});
  const old = shell('old',other);
  body(old);
  start();
  assert.ok(!host() && !host('reply-fixed'), 'an ambiguous transcript never mounts controls');
  navigate('b');
  main.setAttribute('hidden','');
  doc.elementFromPoint = () => other;
  owner.flush();
  assert.ok(old.isConnected && !host() && !host('reply-fixed'));
  const next = shell('b',other);
  body(next);
  owner.emit(added(other,next));
  owner.flush();
  assert.equal(host()?.nextElementSibling,next);
  owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
  assert.ok(other.scrollTop < 500, 'fixed top scrolls the newly visible transcript');
  assert.equal(main.calls.length,0);
});

test('a reply removed inside a detached wrapper before mutation delivery stays retired', t => {
  const {main,owner,navigate,shell,body,initial,start,host,added} = routedReplies(t);
  const wrapper = element({parent:main});
  start();
  navigate('b');
  initial.remove();
  const fromB = shell('b',wrapper);
  body(fromB);
  owner.queue(added(wrapper,fromB));
  wrapper.remove();
  owner.queue({type:'childList',target:main,addedNodes:[],removedNodes:[wrapper]});
  navigate('c');
  main.append(wrapper);
  owner.emit(added(main,wrapper));
  owner.flush();
  assert.ok(fromB.isConnected && !host() && !host('reply-fixed'), 'B cannot gain reply controls in C');
  const fromC = shell('c',wrapper);
  body(fromC);
  owner.emit(added(wrapper,fromC));
  owner.flush();
  assert.equal(host()?.nextElementSibling,fromC);
  owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
  assert.ok(main.scrollTop < 500, 'fixed top scrolls the new reply inside the restored wrapper');
});

for (const splitDelivery of [false,true]) test('a transcript that temporarily loses its main role cannot transfer a B reply to C; split delivery: ' + splitDelivery, t => {
  const {main,owner,navigate,shell,body,initial,start,host,added} = routedReplies(t,true);
  start();
  assert.ok(host('reply-fixed'));
  navigate('b');
  initial.remove();
  const loseMain = {type:'attributes',target:main,attributeName:'role',oldValue:'main',addedNodes:[],removedNodes:[]};
  const old = shell('b',splitDelivery ? null : main);
  body(old);
  if (!splitDelivery) owner.queue(added(main,old));
  main.removeAttribute('role');
  if (splitDelivery) {
    owner.emit(loseMain);
    main.append(old);
    owner.emit(added(main,old));
  } else owner.queue(loseMain);
  navigate('c');
  main.setAttribute('role','main');
  owner.emit({type:'attributes',target:main,attributeName:'role',oldValue:null,addedNodes:[],removedNodes:[]});
  owner.flush();
  assert.ok(old.isConnected && !host() && !host('reply-fixed'));
  const current = shell('c');
  body(current);
  owner.emit(added(main,current));
  owner.flush();
  assert.equal(host()?.nextElementSibling,current);
  owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
  assert.ok(main.scrollTop < 500);
});

for (const [marker,value] of [['data-conversation-role','assistant'],['data-client-defined-widget','writing_block']]) {
  test('an unobserved body keeps its route after losing ' + marker, t => {
    const {main,owner,navigate,shell,body,initial,start,host,added} = routedReplies(t);
    start();
    navigate('b');
    initial.remove();
    const fromB = shell('b');
    const stale = element({parent:fromB,height:2200,attributes:{[marker]:value}});
    owner.queue(added(main,fromB));
    stale.removeAttribute(marker);
    owner.queue({type:'attributes',target:stale,attributeName:marker,oldValue:value,addedNodes:[],removedNodes:[]});
    fromB.remove();
    owner.queue({type:'childList',target:main,addedNodes:[],removedNodes:[fromB]});
    navigate('c');
    const current = shell('c');
    body(current);
    current.append(stale);
    stale.setAttribute(marker,value);
    owner.emit(added(main,current));
    owner.flush();
    assert.ok(!host() && !host('reply-fixed'), 'a body from B cannot scroll in C');
    stale.remove();
    owner.emit({type:'childList',target:current,addedNodes:[],removedNodes:[stale]});
    owner.flush();
    assert.equal(host()?.nextElementSibling,current);
    owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
    assert.ok(main.scrollTop < 500);
  });
}

for (const marker of ['data-conversation-role','data-client-defined-widget']) {
  test('a detached body stays retired after losing its marker: ' + marker, t => {
    const {main,owner,navigate,shell,body,initial,originalBody,start,host,added} = routedReplies(t);
    originalBody.removeAttribute('data-conversation-role');
    originalBody.setAttribute(marker, marker === 'data-client-defined-widget' ? 'writing_block' : 'assistant');
    start();
    navigate('b');
    originalBody.remove();
    owner.emit({type:'childList',target:initial,addedNodes:[],removedNodes:[originalBody]});
    owner.flush();
    const fresh = shell('b');
    body(fresh);
    owner.emit(added(main,fresh));
    owner.flush();
    const fixed = host('reply-fixed'), inline = host();
    assert.ok(fixed && inline);
    originalBody.removeAttribute(marker);
    const wrapper = element({});
    wrapper.append(originalBody);
    fresh.append(wrapper);
    // Even before the observer can reindex the body, neither click may move.
    owner.click(inline.shadowRoot.querySelector('button'));
    owner.click(fixed.shadowRoot.querySelector('button'));
    assert.equal(main.calls.length,0);
    owner.emit(added(fresh,wrapper));
    owner.flush();
    assert.ok(originalBody.isConnected && !host() && !host('reply-fixed'));
  });
}

test('a stale body stays retired across marker migration; a fresh body can use the old shell', t => {
  const {main,owner,navigate,shell,body,initial,originalBody,start,host,added} = routedReplies(t);
  initial.setAttribute('data-conversation-role','assistant');
  start();
  const oldButton = host('reply-fixed').shadowRoot.querySelector('button');
  navigate('b');
  const moved = shell('new-shell');
  moved.setAttribute('data-conversation-role','assistant');
  originalBody.removeAttribute('data-conversation-role');
  moved.append(originalBody);
  owner.emit(added(main,moved));
  owner.flush();
  assert.ok(originalBody.isConnected && !host() && !host('reply-fixed'));
  owner.click(oldButton);
  assert.equal(main.calls.length,0);
  const fresh = body(initial);
  owner.emit(added(initial,fresh));
  owner.flush();
  assert.ok(host()?.nextElementSibling === initial,'new body can use a retained shell');
  owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
  assert.equal(main.calls.length,1);
});

test('inline activation cannot follow a moved reply into the replacement transcript', t => {
  const {doc,main,owner,navigate,initial,start,host,added} = routedReplies(t);
  start();
  const controls = host();
  const replacement = element({tag:'main', parent:doc.body, overflowY:'auto',
    height:730, scrollTop:500, scrollHeight:4000});
  main.setAttribute('hidden','');
  replacement.append(controls,initial);
  owner.queue(added(replacement,initial));
  navigate('b');
  owner.click(controls.shadowRoot.querySelector('button'));
  assert.equal(replacement.scrollTop,500);
  assert.equal(main.calls.length,0);
  owner.flush();
  assert.ok(!host() && !host('reply-fixed'));
});

test('a current reply rebinds when the site moves its existing controls with it', t => {
  const {doc,main,owner,initial,start,host,added} = routedReplies(t);
  start();
  const controls = host();
  const replacement = element({tag:'main', parent:doc.body, overflowY:'auto',
    height:730, scrollTop:500, scrollHeight:4000});
  doc.elementFromPoint = () => replacement;
  main.setAttribute('hidden','');
  replacement.append(controls,initial);
  owner.emit(added(replacement,initial));
  owner.flush();
  assert.notEqual(host(),controls);
  assert.equal(host()?.nextElementSibling,initial);
  assert.ok(host('reply-fixed'));
  owner.click(host().shadowRoot.querySelector('button'));
  assert.ok(replacement.calls.length > 0 && replacement.scrollTop !== 500,
    JSON.stringify({replacement:replacement.calls,old:main.calls}));
  assert.equal(main.calls.length,0);
});

test('a former body cannot be reclassified as a shell solely by its new markers', t => {
  const {main,owner,navigate,shell,body,initial,start,host,added} = routedReplies(t);
  start();
  navigate('b');
  initial.remove();
  const stale = body(main);
  owner.queue(added(main,stale));
  stale.removeAttribute('data-conversation-role');
  owner.queue({type:'attributes',target:stale,attributeName:'data-conversation-role',
    oldValue:'assistant',addedNodes:[],removedNodes:[]});
  stale.setAttribute('data-content-search-unit-key','b:assistant');
  const inner = body(stale);
  navigate('c');
  inner.remove();
  const fresh = body(stale);
  owner.emit(added(stale,fresh));
  owner.flush();
  assert.ok(!host() && !host('reply-fixed'));
  stale.remove();
  const current = shell('c');
  body(current);
  owner.emit(added(main,current));
  owner.flush();
  owner.click(host('reply-fixed').shadowRoot.querySelector('button'));
  assert.ok(main.scrollTop < 500);
});

for (const [order, navigationType, expected, userMarker = 'data-content-search-unit-key', overlap] of [
  ['reply first', 'replace', true], ['URL first', 'replace', true], ['reply first', 'push', false],
  ['reply first', 'replace', true, 'data-conversation-role'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'hidden draft'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'temporarily unmarked draft'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'unique draft loses user marker'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'one draft moves with aliases'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'one draft moves before delivery'],
  ...['separately', 'in a batch', 'before delivery'].flatMap(timing => [
    ['reply first', 'replace', true, 'data-content-search-unit-key', 'draft moves then first reply ' + timing],
    ['reply first', 'replace', true, 'data-content-search-unit-key', 'draft moves and rewraps ' + timing],
    ['reply first', 'replace', true, 'data-content-search-unit-key', 'draft moves twice with reply ' + timing],
    ['reply first', 'replace', true, 'data-content-search-unit-key', 'draft moves and replaces user body ' + timing],
    ['reply first', 'replace', true, 'data-content-search-unit-key', 'draft moves after detach, then first reply ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'draft moves after old reply ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'draft moves before reply in abandoned main ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'reply precedes draft ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'reply precedes user role ' + timing],
    ['reply first', 'replace', true, 'data-content-search-unit-key', 'reply shell marked late ' + timing],
    ['reply first', 'replace', true, 'data-content-search-unit-key', 'reply body marked late ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'user key restored ' + timing],
    ['reply first', 'replace', true, 'data-content-search-unit-key', 'user key restored with native ID ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'user body reused for different message ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'user body reused without marker ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'new user ID changed ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'user ID added then changed ' + timing],
    ['reply first', 'replace', false, 'data-content-search-unit-key', 'user ID changed then restored ' + timing]
  ]),
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'draft user acquires native message ID'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'foreign reply crosses mains'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'foreign reply crosses mains before delivery'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'user body replaced inside stable turn'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'user body replaced inside stable turn before delivery'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'user body replaced by a different message inside reused turn'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'removed user leaves heading and reply'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'abandoned draft replaced before delivery'],
  ['reply first', 'replace', true, 'data-content-search-unit-key', 'unrelated'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'competing draft'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'nested competing draft'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'competing draft loses user marker'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'nested competing draft loses user marker'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'competing drafts merge'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'competing drafts merge before delivery'],
  ['reply first', 'replace', false, 'data-content-search-unit-key', 'competing draft loses user marker before delivery']
]) test(`homepage first chat: ${order}, history ${navigationType}, user marker ${userMarker}, ${overlap || "no overlap"}`, t => {
  const {doc, view} = environment();
  const main = element({tag:'div', parent:doc.body, overflowY:'auto', height:730,
    scrollTop:500, scrollHeight:4000, attributes:{role:'main'}});
  doc.documentElement.lang = 'en';
  doc.createElement = tag => element({tag, connected:false, top:-80, height:24});
  doc.elementFromPoint = () => main;
  view.location = {pathname:'/'};
  view.navigation = {};
  view.requestAnimationFrame = () => 1;
  view.cancelAnimationFrame = () => {};
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win:view, owner, pinReplies:true,
    resolveNavigation:() => ({pinReplyNavigation:true}), regionDirections:{top:true, bottom:true}});
  t.after(() => session.dispose());
  const changeUrl = () => {
    view.location.pathname = '/c/first';
    owner.dispatch(view.navigation, 'currententrychange', {navigationType});
  };
  if (order === 'URL first') changeUrl();
  const userShell = (overlap?.startsWith('user body') || overlap?.includes('replaces user body') ||
    overlap?.startsWith('new user ID')) ? element({tag:'section',parent:main,
    attributes:{'data-turn-id':'user-turn-1'}}) : main;
  const user = element({parent:userShell, height:120, attributes:{
    ...(userShell !== main ? {'data-message-id':'message-1'} : {}),
    [userMarker]: userMarker === 'data-conversation-role' ? 'user' : 'draft:user'}});
  let reply = element({parent:main, contentTop:20, height:2300, attributes:{
    'data-content-search-unit-key':'draft:assistant', 'data-is-streaming':'true'}});
  element({parent:reply, height:2200, attributes:{'data-conversation-role':'assistant'}});
  const deliverBatch = batch => {
    if (overlap.endsWith('before delivery')) batch.forEach(owner.queue);
    else if (overlap.endsWith('in a batch')) owner.emit(...batch);
    else batch.forEach(record => owner.emit(record));
  };
  let other, competingUser, staleReply, scrollport = main;
  const addition = (...nodes) => ({type:'childList',target:main,removedNodes:[],addedNodes:nodes});
  const initial = addition(userShell === main ? user : userShell, reply);
  const earlierReply = overlap?.startsWith('reply precedes draft');
  const lateUser = overlap?.startsWith('reply precedes user role');
  const lateReply = overlap?.startsWith('reply ') && overlap.includes('marked late');
  const newIdentity = overlap?.startsWith('new user ID');
  if (earlierReply) {
    if (overlap.endsWith('separately')) {
      user.remove();
      owner.emit(addition(reply));
      main.append(user);
      owner.emit(addition(user));
    } else deliverBatch([addition(reply), addition(user)]);
  } else if (lateUser) {
    user.removeAttribute(userMarker);
    user.setAttribute('data-message-id','native-1');
    owner.emit(addition(user));
    if (overlap.endsWith('separately')) owner.emit(addition(reply));
    user.setAttribute('data-conversation-role','user');
    const role = {type:'attributes',target:user,attributeName:'data-conversation-role',oldValue:null,
      addedNodes:[],removedNodes:[]};
    deliverBatch(overlap.endsWith('separately') ? [role] : [addition(reply),role]);
  } else if (lateReply) {
    const content = reply.querySelector('[data-conversation-role="assistant"]');
    const shellMarkedLate = overlap.includes('shell');
    const key = reply.getAttribute(userMarker);
    content.removeAttribute('data-conversation-role');
    if (shellMarkedLate) reply.removeAttribute(userMarker);
    owner.emit(addition(user));
    if (overlap.endsWith('separately')) owner.emit(addition(reply));
    const mark = (target,attributeName,value) => {
      target.setAttribute(attributeName,value);
      return {type:'attributes',target,attributeName,oldValue:null,addedNodes:[],removedNodes:[]};
    };
    const batch = [mark(content,'data-conversation-role','assistant')];
    if (shellMarkedLate) batch.unshift(mark(reply,userMarker,key));
    deliverBatch(overlap.endsWith('separately') ? batch : [addition(reply),...batch]);
  } else if (!newIdentity) {
    if (overlap?.includes('with native ID')) user.setAttribute('data-message-id','native-1');
    owner.emit(initial);
  }
  if (!lateUser && !lateReply) owner.flush();
  if (earlierReply || lateUser || lateReply) {}
  else if (newIdentity) {
    const change = {type:'attributes',target:user,attributeName:'data-message-id',oldValue:'message-1',addedNodes:[],removedNodes:[]};
    if (overlap.endsWith('separately')) owner.emit(initial);
    user.setAttribute('data-message-id','message-2');
    deliverBatch(overlap.endsWith('separately') ? [change] : [initial,change]);
  }
  else if (overlap === 'hidden draft') main.setAttribute('hidden','');
  else if (overlap === 'temporarily unmarked draft') {
    main.removeAttribute('role');
    owner.queue({type:'attributes', target:main, attributeName:'role', oldValue:'main', removedNodes:[], addedNodes:[]});
  }
  else if (overlap === 'unique draft loses user marker') {
    const attr = 'data-content-search-unit-key';
    user.removeAttribute(attr);
    owner.queue({type:'attributes', target:user, attributeName:attr, oldValue:'draft:user', removedNodes:[], addedNodes:[]});
  }
  else if (overlap?.startsWith('one draft moves')) {
    const deliver = overlap.endsWith('before delivery') ? owner.queue : owner.emit;
    const replacement = element({tag:'main', parent:doc.body, overflowY:'auto', height:730,
      scrollTop:500, scrollHeight:4000});
    const wrap = element({parent:replacement, attributes:{'data-turn-key':'first'}});
    wrap.append(user);
    const alias = element({parent:user, attributes:{'data-message-author-role':'user'}});
    replacement.append(reply);
    deliver({type:'childList', target:main, removedNodes:[user,reply], addedNodes:[]});
    main.remove();
    deliver({type:'childList', target:doc.body, removedNodes:[main], addedNodes:[replacement]});
    deliver({type:'childList', target:wrap, removedNodes:[], addedNodes:[user,alias]});
    scrollport = replacement;
    doc.elementFromPoint = () => replacement;
  }
  else if (overlap?.startsWith('foreign reply crosses mains')) {
    const deliver = overlap.endsWith('before delivery') ? owner.queue : owner.emit;
    other = element({tag:'main',parent:doc.body,overflowY:'auto',height:730});
    staleReply = element({parent:other,contentTop:80,height:2300,
      attributes:{'data-content-search-unit-key':'old:assistant'}});
    element({parent:staleReply,height:2100,attributes:{'data-message-author-role':'assistant'}});
    deliver({type:'childList',target:doc.body,addedNodes:[other],removedNodes:[]});
    deliver({type:'childList',target:other,addedNodes:[staleReply],removedNodes:[]});
    main.append(staleReply);
    deliver({type:'childList',target:other,addedNodes:[],removedNodes:[staleReply]});
    deliver({type:'childList',target:main,addedNodes:[staleReply],removedNodes:[]});
  }
  else if (overlap?.startsWith('draft moves ')) {
    const destination = element({tag:'main',parent:doc.body,overflowY:'auto',height:730,
      scrollTop:500,scrollHeight:4000});
    reply.remove();
    owner.emit({type:'childList',target:main,addedNodes:[],removedNodes:[reply]});
    const batch = [];
    const record = change => overlap.endsWith('separately') ? owner.emit(change) : batch.push(change);
    const add = (target, node) => record({type:'childList',target,addedNodes:[node],removedNodes:[]});
    add(doc.body,destination);
    const detached = overlap.includes('after detach');
    const draft = userShell === main ? user : userShell;
    const removeUser = {type:'childList',target:main,addedNodes:[],removedNodes:[draft]};
    if (detached) {
      user.remove();
      owner.emit(removeUser);
    }
    const moveUser = () => {
      destination.append(draft);
      if (!detached) record(removeUser);
      add(destination,draft);
    };
    const retire = () => {
      main.remove();
      record({type:'childList',target:doc.body,addedNodes:[],removedNodes:[main]});
    };
    const addReply = (parent = destination) => {
      reply = element({parent,contentTop:20,height:2300,
        attributes:{'data-content-search-unit-key':'destination:assistant','data-is-streaming':'true'}});
      element({parent:reply,height:2200,attributes:{'data-conversation-role':'assistant'}});
      add(parent,reply);
    };
    if (overlap.includes('abandoned main')) {
      moveUser();
      addReply(main);
      destination.append(reply);
      record({type:'childList',target:main,addedNodes:[],removedNodes:[reply]});
      add(destination,reply);
    } else {
      if (expected) moveUser();
      if (overlap.includes('replaces user body')) {
        user.remove();
        const replacement = element({parent:draft,height:120,attributes:{[userMarker]:'draft:user','data-message-id':'message-1'}});
        record({type:'childList',target:draft,addedNodes:[replacement],removedNodes:[user]});
      }
      addReply();
      if (!expected) moveUser();
    }
    retire();
    let final = destination;
    if (overlap.includes('rewraps')) {
      const wrapper = element({parent:destination});
      add(destination,wrapper);
      wrapper.append(user);
      record({type:'childList',target:destination,addedNodes:[],removedNodes:[user]});
      add(wrapper,user);
    } else if (overlap.includes('twice')) {
      final = element({tag:'main',parent:doc.body,overflowY:'auto',height:730,scrollTop:500,scrollHeight:4000});
      add(doc.body,final);
      final.append(user,reply);
      record({type:'childList',target:destination,addedNodes:[],removedNodes:[user,reply]});
      record({type:'childList',target:final,addedNodes:[user,reply],removedNodes:[]});
      destination.remove();
      record({type:'childList',target:doc.body,addedNodes:[],removedNodes:[destination]});
    }
    deliverBatch(batch);
    scrollport = final;
    doc.elementFromPoint = () => final;
  }
  else if (overlap?.startsWith('user body reused')) {
    if (overlap.includes('without marker')) {
      user.removeAttribute(userMarker);
      owner.emit({type:'attributes',target:user,attributeName:userMarker,oldValue:'draft:user',addedNodes:[],removedNodes:[]});
    }
    user.setAttribute('data-message-id','message-2');
    deliverBatch([{type:'attributes', target:user, attributeName:'data-message-id', oldValue:'message-1',
      addedNodes:[], removedNodes:[]}]);
  }
  else if (overlap === 'draft user acquires native message ID') {
    user.setAttribute('data-message-id','message-1');
    owner.emit({type:'attributes',target:user,attributeName:'data-message-id',oldValue:null,addedNodes:[],removedNodes:[]});
  }
  else if (overlap?.startsWith('user key restored')) {
    const set = value => {
      const oldValue = user.getAttribute(userMarker);
      user.setAttribute(userMarker,value);
      return {type:'attributes',target:user,attributeName:userMarker,oldValue,addedNodes:[],removedNodes:[]};
    };
    if (overlap.endsWith('separately')) {
      owner.emit(set('other:user'));
      owner.emit(set('draft:user'));
    } else deliverBatch([set('other:user'),set('draft:user')]);
  }
  else if (overlap?.startsWith('user ID ')) {
    const attr = 'data-message-id';
    const set = value => {
      const oldValue = user.getAttribute(attr);
      user.setAttribute(attr,value);
      return {type:'attributes',target:user,attributeName:attr,oldValue,addedNodes:[],removedNodes:[]};
    };
    const restored = overlap.includes('restored');
    if (restored) owner.emit(set('message-1'));
    if (overlap.endsWith('separately')) {
      owner.emit(set(restored ? 'message-2' : 'message-1'));
      owner.emit(set(restored ? 'message-1' : 'message-2'));
    } else deliverBatch([set(restored ? 'message-2' : 'message-1'),set(restored ? 'message-1' : 'message-2')]);
  }
  else if (overlap?.startsWith('user body replaced')) {
    const deliver = overlap.endsWith('before delivery') ? owner.queue : owner.emit;
    user.remove();
    const next = element({parent:userShell,height:120,attributes:{
      [userMarker]:'draft:user','data-message-id':overlap.includes('different message') ? 'message-2' : 'message-1'}});
    deliver({type:'childList',target:userShell,removedNodes:[user],addedNodes:[next]});
  }
  else if (overlap === 'removed user leaves heading and reply') {
    const heading = element({tag:'h4', parent:main, attributes:{'data-conversation-role':'user'}});
    owner.emit({type:'childList', target:main, removedNodes:[], addedNodes:[heading]});
    user.remove();
    owner.emit({type:'childList', target:main, removedNodes:[user], addedNodes:[]});
  }
  else if (overlap === 'abandoned draft replaced before delivery') {
    user.remove();
    const old = reply;
    old.remove();
    reply = element({parent:main, contentTop:20, height:2300,
      attributes:{'data-content-search-unit-key':'unrelated:assistant','data-is-streaming':'true'}});
    element({parent:reply, height:2200, attributes:{'data-conversation-role':'assistant'}});
    owner.queue({type:'childList', target:main, removedNodes:[user,old], addedNodes:[reply]});
  }
  else if (overlap) {
    const parent = overlap.startsWith('nested') ? main : doc.body;
    other = element({tag:'main', parent, overflowY:'auto', height:730, scrollHeight:4000});
    const markerLost = overlap.includes('loses user marker');
    const turn = element({parent:other, height:120, attributes:markerLost ? {'data-conversation-role':'user'} :
      {'data-content-search-unit-key':overlap.includes('competing draft') ? 'competing:user' : 'unrelated:assistant'}});
    const appear = {type:'childList', target:parent, removedNodes:[], addedNodes:[other]};
    const deliver = overlap.endsWith('before delivery') ? owner.queue : owner.emit;
    deliver(appear);
    if (markerLost) {
      competingUser = turn;
      turn.removeAttribute('data-conversation-role');
      owner.queue({type:'attributes', target:turn, attributeName:'data-conversation-role', oldValue:'user', removedNodes:[], addedNodes:[]});
    }
    if (overlap.startsWith('competing drafts merge')) {
      const peer = element({parent:other, contentTop:35, height:2200, attributes:{'data-content-search-unit-key':'competing:assistant'}});
      element({parent:peer, height:2100, attributes:{'data-conversation-role':'assistant'}});
      deliver({type:'childList', target:other, removedNodes:[], addedNodes:[turn,peer]});
      main.removeAttribute('role');
      deliver({type:'attributes', target:main, attributeName:'role', oldValue:'main', removedNodes:[], addedNodes:[]});
      main.append(turn,peer);
      deliver({type:'childList', target:other, removedNodes:[turn,peer], addedNodes:[]});
      deliver({type:'childList', target:main, removedNodes:[], addedNodes:[turn,peer]});
    }
    assert.ok(turn.isConnected);
  }
  if (order === 'reply first') changeUrl();
  competingUser?.setAttribute('data-conversation-role','user');
  main.removeAttribute('hidden');
  main.setAttribute('role','main');
  other?.setAttribute('hidden','');
  reply.setAttribute('data-is-streaming','false');
  owner.emit({type:'attributes', target:reply, attributeName:'data-is-streaming', removedNodes:[], addedNodes:[]});
  owner.flush();
  const inline = doc.querySelector('[data-opendesk-ai-scroll-navigation="reply"]');
  const fixed = doc.querySelector('[data-opendesk-ai-scroll-navigation="reply-fixed"]');
  assert.equal(Boolean(inline && fixed), expected);
  if (expected) {
    assert.equal(inline.nextElementSibling, reply);
    if (staleReply) assert.ok(!doc.querySelectorAll('[data-opendesk-ai-scroll-navigation="reply"]')
      .some(host=>host.nextElementSibling === staleReply),'a foreign assistant turn cannot gain navigation after moving');
    owner.click(fixed.shadowRoot.querySelector('button'));
    assert.equal(scrollport.calls.length, 1, 'the first reply can be reached after the URL change');
  } else {
    assert.ok(!inline && !fixed, 'an unproven handoff does not adopt a draft');
    assert.equal(scrollport.scrollTop,500);
    const fresh = element({parent:scrollport, contentTop:20, height:2200, attributes:{'data-content-search-unit-key':'fresh:assistant'}});
    element({parent:fresh, height:2100, attributes:{'data-conversation-role':'assistant'}});
    owner.emit({type:'childList', target:scrollport, removedNodes:[], addedNodes:[fresh]});
    owner.flush();
    assert.equal(doc.querySelector('[data-opendesk-ai-scroll-navigation="reply"]')?.nextElementSibling,fresh);
    const freshPin = doc.querySelector('[data-opendesk-ai-scroll-navigation="reply-fixed"]');
    assert.ok(freshPin);
    owner.click(freshPin.shadowRoot.querySelector('button'));
    assert.ok(scrollport.scrollTop < 500);
  }
});

test('natural-height editable writing block uses its local Chinese action and outer scrollport', () => {
  const {doc, view, root} = environment();
  const main = element({tag: 'main', parent: doc.body, overflowY: 'auto',
    scrollHeight: 17677, scrollTop: 10951, scrollLeft: 63});
  const turn = element({parent: main, contentTop: 5200, height: 11564,
    attributes: {'data-content-search-unit-key': 'writing-turn'}});
  const scope = element({parent: turn, contentTop: 0, height: 11564, position: 'relative'});
  const toolbar = header({parent: scope, top: 100, position: 'sticky', editor: true});
  const anchor = toolbar.querySelector('button');
  anchor.setAttribute('aria-label', '打开编辑器');
  element({tag: 'button', parent: toolbar, height: 34, attributes: {'aria-label': '其他操作'}});
  const target = element({parent: scope, contentTop: 52, height: 11496,
    attributes: {contenteditable: 'true'}});
  element({tag: 'pre', parent: target, height: 800});
  const bindings = conversation.findRegionBindings(doc, view);
  assert.deepEqual(bindings, [{header: toolbar, anchor, target, main, kind: 'region'}]);
  assert.equal(conversation.jumpRegionTop(bindings[0], doc, view), true);
  assert.equal(target.getBoundingClientRect().top, 158, 'content clears the sticky toolbar');
  assert.equal(main.scrollLeft, 63);
  assert.ok(main.scrollTop > 0, 'local content is not the conversation origin');
  assert.deepEqual(target.calls, []);
  assert.deepEqual(root.calls, []);
});

test('Chinese editor toolbar with ambiguous content never becomes a conversation shortcut', () => {
  const {doc, view, main, rows: [{toolbar, anchor, target}]} = controlledEditors();
  anchor.setAttribute('aria-label', '打开编辑器');
  anchor.setAttribute('aria-controls', 'missing-target');
  assert.deepEqual(conversation.findRegionBindings(doc, view), []);
  assert.deepEqual(target.calls, []);
  assert.deepEqual(main.calls, []);
  element({tag: 'button', parent: toolbar, height: 34, attributes: {'aria-label': 'Open editor'}});
  assert.equal(findHeaderAction(toolbar, view), null, 'multiple editor actions are ambiguous');
});

test('a self-scrolling contenteditable retains editor scroll isolation', () => {
  const {doc, view, root, main, rows: [{toolbar, anchor, target}]} = controlledEditors();
  target.tagName = 'DIV';
  target.setAttribute('contenteditable', 'true');
  anchor.setAttribute('aria-label', '打开编辑器');
  const bindings = conversation.findRegionBindings(doc, view);
  assert.deepEqual(bindings, [{header: toolbar, anchor, target, main, kind: 'editor'}]);
  assert.equal(conversation.jumpRegionTop(bindings[0], doc, view), true);
  assertScroll(target, 0, 27);
  assert.equal(main.scrollTop, 940);
  assert.deepEqual(main.calls, []);
  assert.deepEqual(root.calls, []);
});

test('removing only the injected host schedules its restoration beside the same anchor', t => {
  const {doc, view, rows: [{toolbar, anchor}]} = controlledEditors();
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win: view, owner});
  t.after(() => session.dispose());
  const selector = '[data-opendesk-chatgpt-jump-top]';
  const previous = toolbar.querySelector(selector);
  assert.ok(previous?.isConnected);
  previous.remove();
  owner.emit({type: 'childList', target: toolbar, addedNodes: [], removedNodes: [previous]});
  owner.flush();
  const restored = toolbar.querySelector(selector);
  assert.ok(restored?.isConnected, 'React removing the host must trigger a remount');
  assert.notEqual(restored, previous);
  assert.equal(restored.nextElementSibling, anchor);
  assert.equal(toolbar.querySelectorAll(selector).length, 1);
});

test('target id changes retire and restore the aria-controls binding through observation', t => {
  const {doc, view, rows: [{toolbar, target}]} = controlledEditors();
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win: view, owner});
  t.after(() => session.dispose());
  const selector = '[data-opendesk-chatgpt-jump-top]';
  const originalId = target.id;
  assert.ok(toolbar.querySelector(selector));
  target.setAttribute('id', 'unreferenced-editor');
  owner.emit({type: 'attributes', attributeName: 'id', target});
  owner.flush();
  assert.ok(!toolbar.querySelector(selector), 'id changes must retire the stale binding');
  assert.equal(session.isMounted(), false);
  target.setAttribute('id', originalId);
  owner.emit({type: 'attributes', attributeName: 'id', target});
  owner.flush();
  assert.ok(toolbar.querySelector(selector)?.isConnected);
  assert.equal(session.isMounted(), true);
});

test('multiple aria-controls bindings share one document ID index per discovery', () => {
  const {doc, view, rows} = controlledEditors(2);
  const query = doc.querySelectorAll;
  let scans = 0;
  doc.querySelectorAll = selector => {
    if (selector === '[id]') scans++;
    return query(selector);
  };
  const bindings = conversation.findRegionBindings(doc, view);
  assert.deepEqual(bindings.map(binding => binding.target), rows.map(row => row.target));
  assert.equal(scans, 1);
});

function writingViewer() {
  const env = environment();
  const main = element({tag: 'main', parent: env.doc.body, overflowY: 'auto',
    scrollHeight: 17677, scrollTop: 10951, scrollLeft: 63});
  element({tag: 'article', parent: main,
    attributes: {'data-testid': 'conversation-turn-1'}});
  const aside = element({tag: 'aside', parent: main});
  const section = element({tag: 'section', parent: aside});
  const toolbar = header({parent: section, top: 8});
  const close = toolbar.querySelector('button');
  close.setAttribute('aria-label', '关闭查看器');
  for (const label of ['复制', '撤销', '重做', '下载', '全屏']) {
    element({tag: 'button', parent: toolbar, height: 34,
      attributes: {'aria-label': label}});
  }
  const body = element({parent: section});
  const scroller = element({parent: body, top: 60, height: 899,
    scrollHeight: 11846, scrollTop: 8000, scrollLeft: 27, overflowY: 'auto'});
  const target = element({parent: scroller, contentTop: 24, height: 11684,
    attributes: {contenteditable: 'true'}});
  return {...env, main, aside, toolbar, close, scroller, target};
}

test('aside writing viewer scrolls its own body and never supplies the global header', () => {
  const {doc, view, root, main, toolbar, scroller, target} = writingViewer();
  assert.equal(chooseConversationHeader(doc, view, main), null);
  const bindings = conversation.findRegionBindings(doc, view);
  assert.deepEqual(bindings, [{header: toolbar, anchor: toolbar.children.at(-1),
    target, main, kind: 'region'}]);
  assert.equal(scroller.contains(toolbar), false, 'viewer toolbar is outside the scrollport');
  assert.equal(conversation.jumpRegionTop(bindings[0], doc, view), true);
  assertScroll(scroller, 12, 27);
  assert.equal(target.getBoundingClientRect().top, 72);
  assert.deepEqual(target.calls, []);
  assert.equal(main.scrollTop, 10951);
  assert.equal(root.scrollTop, 1200);
  assert.deepEqual(main.calls, []);
  assert.deepEqual(root.calls, []);
  const globalHeader = header({parent: main});
  assert.equal(chooseConversationHeader(doc, view, main), globalHeader);
});

test('ordinary navigation aside stays excluded even with editor content and a scrollport', () => {
  const {doc, view, root, main, toolbar, close, scroller} = writingViewer();
  close.setAttribute('aria-label', '关闭导航');
  assert.equal(findHeaderAction(toolbar, view), null);
  assert.equal(chooseConversationHeader(doc, view, main), null);
  assert.deepEqual(conversation.findRegionBindings(doc, view), []);
  assert.deepEqual(scroller.calls, []);
  assert.deepEqual(main.calls, []);
  assert.deepEqual(root.calls, []);
});

test('aside writing viewer rejects ambiguous multiple editors', () => {
  const {doc, view, root, main, toolbar, scroller} = writingViewer();
  element({tag: 'textarea', parent: scroller, height: 400});
  assert.equal(findHeaderAction(toolbar, view), null);
  assert.deepEqual(conversation.findRegionBindings(doc, view), []);
  assert.equal(chooseConversationHeader(doc, view, main), null);
  assert.deepEqual(scroller.calls, []);
  assert.deepEqual(main.calls, []);
  assert.deepEqual(root.calls, []);
});

test('aside writing viewer without an inside scrollport cannot bind to the outer conversation', () => {
  const {doc, view, root, main, toolbar, scroller} = writingViewer();
  scroller.style.overflowY = 'visible';
  assert.equal(findHeaderAction(toolbar, view), null);
  assert.deepEqual(conversation.findRegionBindings(doc, view), []);
  assert.equal(chooseConversationHeader(doc, view, main), null);
  assert.deepEqual(main.calls, []);
  assert.deepEqual(root.calls, []);
});

test('aside writing viewer with an empty inner scrollport cannot fall through to a scrolling ancestor', () => {
  const {doc, view, root, main, aside, toolbar, scroller} = writingViewer();
  scroller.scrollHeight = scroller.clientHeight;
  scroller.scrollTop = 0;
  aside.style.overflowY = 'auto';
  aside.scrollHeight = 14000;
  aside.scrollTop = 300;
  assert.equal(findHeaderAction(toolbar, view), null);
  assert.deepEqual(conversation.findRegionBindings(doc, view), []);
  assert.equal(chooseConversationHeader(doc, view, main), null);
  assert.deepEqual(scroller.calls, []);
  assert.deepEqual(aside.calls, []);
  assert.deepEqual(main.calls, []);
  assert.deepEqual(root.calls, []);
});

test('no discoverable regions yields an empty binding list', () => {
  const {doc, view} = environment();
  assert.deepEqual(conversation.findRegionBindings(doc, view), []);
});

test('no conversation turns means no scroll', () => {
  const doc = {body: {}, documentElement: {}, scrollingElement: {}};
  assert.equal(jumpConversationTop({querySelector: () => null}, doc, win), false);
});

function nativeMessageActions(parent, labels) {
  const toolbar = element({parent, height: 40});
  const buttons = labels.map(label => {
    const wrapper = element({tag: 'span', parent: toolbar, height: 34});
    return element({tag: 'button', parent: wrapper, height: 34,
      attributes: {'aria-label': label}});
  });
  return {toolbar, buttons, anchor: buttons[0].parentElement};
}

function nativeMessages({assistant = false} = {}) {
  const env = environment();
  const main = element({tag: 'main', parent: env.doc.body, overflowY: 'auto',
    scrollHeight: 5000, scrollTop: 1400, scrollLeft: 63});
  const pair = element({parent: main, contentTop: 500, height: 3000});
  const user = element({parent: pair, contentTop: 0, height: 800,
    attributes: {'data-content-search-unit-key': 'user-message'}});
  const userActions = nativeMessageActions(user, ['复制消息', '共享提示', '编辑消息']);
  if (!assistant) return {...env, main, pair, user, target: user, ...userActions};
  const response = element({parent: pair, contentTop: 900, height: 1800});
  const content = element({parent: response, contentTop: 0, height: 1600});
  const target = element({parent: content, contentTop: 0, height: 1500,
    attributes: {'data-content-search-unit-key': 'assistant-message',
      'data-chatgpt-search-unit-key': 'assistant-message'}});
  const actions = nativeMessageActions(pair, ['复制', '评价回复', '重新生成回复']);
  return {...env, main, pair, user, userActions, target, ...actions};
}

test('current DIL assistant footer uses More without requiring a closed regenerate menu', () => {
  const f = dilMindmapReply();
  f.pair.setAttribute('data-talvt-turn-state', 'complete');
  f.toolbar.setAttribute('class', 'turn-action-controls');
  f.buttons[2].setAttribute('aria-label', '更多操作');
  f.content.querySelector('[data-d-component]').removeAttribute('data-d-component');
  element({parent:f.content, attributes:{'data-markdown-text-style':'assistant-message'}});
  const binding = () => conversation.findRegionBindings(f.doc, f.view)
    .find(item => item.answerRoot === f.original);
  assert.ok(binding()?.header === f.toolbar);
  assert.ok(binding()?.target === f.original);
  f.buttons[1].setAttribute('aria-label', '反馈');
  assert.ok(binding()?.target === f.original, 'the live ChatGPT Feedback menu still owns this reply');
  const viewer = f.open();
  assert.ok(binding()?.target === viewer, 'the new body marker also survives mindmap replacement');
  f.close(viewer);
  for (const label of ['复制', '评价回复', '反馈', '更多操作']) {
    const duplicate=element({tag:'button',parent:f.toolbar,attributes:{'aria-label':label}});
    assert.equal(binding(), undefined, `reject duplicate ${label}`);
    duplicate.remove();
  }
  element({parent:f.pair,attributes:{class:'turn-action-controls'}});
  assert.equal(binding(), undefined, 'never choose between duplicate direct footers');
});

test('a writing-only reply skips native footer navigation but keeps it for surrounding prose', () => {
  const {doc, view, pair, target: reply, toolbar, buttons} = nativeMessages({assistant: true});
  pair.setAttribute('data-talvt-turn-state', 'complete');
  reply.setAttribute('data-content-search-unit-key', 'turn:writing:assistant');
  reply.removeAttribute('data-chatgpt-search-unit-key');
  toolbar.setAttribute('class', 'turn-action-controls');
  buttons[2].setAttribute('aria-label', '更多操作');
  const roleHeading = element({tag: 'h4', parent: reply, height: 1,
    attributes: {class: 'sr-only', 'data-conversation-role': 'assistant'}});
  const body = element({parent: reply, height: 1400});
  const widget = element({parent: body, height: 1400,
    attributes: {'data-client-defined-widget': 'writing_block'}});
  const surface = element({parent: widget, height: 1400});
  const writingToolbar = header({parent: surface, position: 'sticky', editor: true});
  element({parent: surface, height: 1300, attributes: {contenteditable: 'true', role: 'textbox'}});
  const bindings = () => conversation.findRegionBindings(doc, view)
    .filter(({target}) => reply.contains(target));
  assert.deepEqual(bindings().map(({header}) => header), [writingToolbar]);
  const paragraph = element({tag: 'p', parent: body, height: 30});
  assert.deepEqual(bindings().map(({header}) => header), [writingToolbar, toolbar]);
  paragraph.remove();
  roleHeading.removeAttribute('class');
  assert.deepEqual(bindings().map(({header}) => header), [writingToolbar, toolbar]);
});

const jumpHostSelector = '[data-opendesk-chatgpt-jump-top]';

test('native user message mounts beside copy wrapper and keeps content root as target', t => {
  const {doc, view, main, target, toolbar, anchor, buttons} = nativeMessages();
  assert.deepEqual(conversation.findRegionBindings(doc, view),
    [{header: toolbar, anchor, target, main, kind: 'region'}]);
  const session = conversation.installJumpToTop({doc, win: view, owner: observerOwner()});
  t.after(() => session.dispose());
  const host = toolbar.querySelector(jumpHostSelector);
  assert.ok(host?.isConnected);
  assert.equal(host.parentElement, toolbar);
  assert.equal(host.nextElementSibling, anchor);
  assert.equal(anchor.querySelector(jumpHostSelector), null, 'preserve native tooltip wrapper');
  session.refresh();
  assert.equal(toolbar.querySelectorAll(jumpHostSelector).length, 1);
  assert.deepEqual(toolbar.querySelectorAll('button'), buttons, 'native actions stay unchanged');
});

test('native user message rejects duplicate copy or editor markers', () => {
  for (const label of ['复制消息', '编辑消息']) {
    const {doc, view, target, toolbar} = nativeMessages();
    assert.equal(conversation.findRegionBindings(doc, view).length, 1);
    const wrapper = element({tag: 'span', parent: toolbar, height: 34});
    const duplicate = element({tag: 'button', parent: wrapper, height: 34,
      attributes: {'aria-label': label}});
    assert.deepEqual(conversation.findRegionBindings(doc, view), [], label);
    duplicate.remove();
    assert.equal(conversation.findRegionBindings(doc, view)[0].target, target);
  }
});

test('native assistant sibling footer targets assistant content instead of preceding user', t => {
  const {doc, view, root, main, pair, user, userActions, target, toolbar, anchor} =
    nativeMessages({assistant: true});
  assert.equal(target.parentElement.parentElement.parentElement, pair);
  assert.equal(pair.contains(user), true);
  assert.equal(target.contains(toolbar), false);
  const bindings = conversation.findRegionBindings(doc, view);
  assert.deepEqual(bindings, [
    {header: userActions.toolbar, anchor: userActions.anchor, target: user, main, kind: 'region'},
    {header: toolbar, anchor, target, main, kind: 'reply', answerRoot: target}
  ]);
  const session = conversation.installJumpToTop({doc, win: view, owner: observerOwner()});
  t.after(() => session.dispose());
  assert.equal(toolbar.querySelector(jumpHostSelector)?.parentElement, toolbar.lastElementChild);
  assert.ok(toolbar.lastElementChild.hasAttribute('data-ai-answer-tools'));
  assert.equal(conversation.jumpRegionTop(bindings[1], doc, view), true);
  assertScroll(main, 1328);
  assert.equal(target.getBoundingClientRect().top, main.getBoundingClientRect().top + 72);
  assert.notEqual(user.getBoundingClientRect().top, target.getBoundingClientRect().top);
  assert.deepEqual(root.calls, []);
});

test('native assistant footer fails closed for multiple assistant roots or feedback markers', () => {
  for (const ambiguity of ['assistant', 'feedback']) {
    const {doc, view, pair, toolbar, user} = nativeMessages({assistant: true});
    assert.equal(conversation.findRegionBindings(doc, view).length, 2);
    if (ambiguity === 'assistant') {
      element({parent: pair, height: 900,
        attributes: {'data-content-search-unit-key': 'second-assistant',
          'data-chatgpt-search-unit-key': 'second-assistant'}});
    } else {
      element({tag: 'button', parent: toolbar, height: 34,
        attributes: {'aria-label': '评价回复'}});
    }
    assert.deepEqual(conversation.findRegionBindings(doc, view).map(binding => binding.target),
      [user], ambiguity);
  }
});

test('native code copy is not a message footer and TURN descendants invalidate action groups', () => {
  const {doc, view, target, toolbar, anchor} = nativeMessages({assistant: true});
  const code = element({tag: 'pre', parent: target, height: 800});
  const codeActions = nativeMessageActions(code, ['复制', '复制代码']);
  const bindings = conversation.findRegionBindings(doc, view);
  assert.equal(bindings.length, 2);
  assert.equal(bindings[1].header, toolbar);
  assert.equal(bindings[1].anchor, anchor);
  toolbar.remove();
  assert.equal(conversation.findRegionBindings(doc, view).some(binding => binding.target === target), false);
  assert.equal(codeActions.toolbar.querySelector(jumpHostSelector), null);
  for (const attributes of [
    {'data-testid': 'conversation-turn-nested'},
    {'data-content-search-unit-key': 'nested'},
    {'data-message-author-role': 'assistant'},
    {'data-message-role': 'user'}
  ]) {
    const fixture = nativeMessages();
    element({parent: fixture.toolbar, height: 40, attributes});
    assert.deepEqual(conversation.findRegionBindings(fixture.doc, fixture.view), []);
  }
});

test('native message lifecycle revalidates action labels and assistant identity attributes', t => {
  const {doc, view, target, toolbar, buttons, anchor} = nativeMessages();
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win: view, owner});
  t.after(() => session.dispose());
  assert.equal(session.isMounted(), true);
  buttons[2].setAttribute('aria-label', 'unrelated action');
  owner.emit({type: 'attributes', attributeName: 'aria-label', target: buttons[2]});
  owner.flush();
  assert.equal(toolbar.querySelector(jumpHostSelector), null);
  assert.equal(session.isMounted(), false);
  buttons[2].setAttribute('aria-label', '编辑消息');
  owner.emit({type: 'attributes', attributeName: 'aria-label', target: buttons[2]});
  owner.flush();
  assert.equal(toolbar.querySelector(jumpHostSelector)?.nextElementSibling, anchor);
  target.setAttribute('data-chatgpt-search-unit-key', 'now-assistant');
  owner.emit({type: 'attributes', attributeName: 'data-chatgpt-search-unit-key', target});
  owner.flush();
  assert.equal(toolbar.querySelector(jumpHostSelector), null);
  assert.equal(session.isMounted(), false);
});


for (const sessionKey of ['default', 'prompt-shortcuts']) {
  test(`shared adapter tracks repeated ${sessionKey} install/dispose and retires old listeners`, t => {
    const {doc, view, main, root, rows: [{toolbar, target}]} = controlledEditors();
    const owners = [], sessions = [], buttons = [];
    t.after(() => owners.forEach(owner => owner.dispose()));
    for (let index = 0; index < 3; index++) {
      const owner = observerOwner();owners.push(owner);
      const session = conversation.installJumpToTop({doc, win: view, owner, sessionKey,
        regionDirections: {top: true, bottom: true}});
      sessions.push(session);
      assert.equal(toolbar.querySelectorAll('[data-opendesk-chatgpt-jump-top]').length, 1);
      if (index) assert.equal(sessions[index - 1].isMounted(), false, 'replacement disposes the previous session');
      const host = toolbar.querySelector('[data-opendesk-chatgpt-jump-top]');
      const [top, bottom] = host.shadowRoot.querySelectorAll('button');
      assert.equal(top.dataset.scrollNavKey, 'regionTop');
      assert.equal(bottom.dataset.scrollNavKey, 'regionBottom');
      const beforeStaleClicks = target.calls.length;
      owners.slice(0, -1).forEach((oldOwner, oldIndex) => {
        oldOwner.dispose();oldOwner.flush();oldOwner.click(buttons[oldIndex]);
      });
      assert.equal(target.calls.length, beforeStaleClicks, 'replaced owners have no live click listeners');
      assert.equal(session.isMounted(), true, 'late disposal of an old owner cannot remove its replacement');
      const count = target.calls.length;
      owner.click(bottom);assertScroll(target, 1420, 27);
      owner.click(top);assertScroll(target, 0, 27);
      assert.equal(target.calls.length, count + 2);
      buttons.push(top);
    }
    owners.at(-1).dispose();
    assert.equal(toolbar.querySelectorAll('[data-opendesk-chatgpt-jump-top]').length, 0);
    const count = target.calls.length;
    owners.forEach((owner, index) => {owner.click(buttons[index]);owner.flush();});
    assert.equal(target.calls.length, count, 'disposed controls cannot scroll');
    assert.deepEqual(main.calls, []);assert.deepEqual(root.calls, []);
  });
}

for (const order of [['default', 'prompt-shortcuts'], ['prompt-shortcuts', 'default']]) {
  test(`Program and trusted navigation coexist without duplicate up arrows: ${order.join(' then ')}`, t => {
    const {doc, view, root, main, rows: [{toolbar, target}]} = controlledEditors();
    const owners = new Map(), sessions = new Map();
    t.after(() => owners.forEach(owner => owner.dispose()));
    for (const sessionKey of order) {
      const owner = observerOwner();owners.set(sessionKey, owner);
      sessions.set(sessionKey, conversation.installJumpToTop({doc, win: view, owner, sessionKey,
        regionDirections: {top: true, bottom: sessionKey !== 'default'}}));
    }
    // Deliver the DOM mutation a real observer sees when the other owner mounts.
    owners.get('prompt-shortcuts').emit({type: 'childList', target: toolbar,
      addedNodes: toolbar.querySelectorAll('[data-opendesk-chatgpt-jump-top="host"]'), removedNodes: []});
    owners.get('prompt-shortcuts').flush();
    const controls = () => toolbar.querySelectorAll('[data-opendesk-chatgpt-jump-top]')
      .flatMap(host => host.shadowRoot.querySelectorAll('button'));
    assert.deepEqual(controls().map(button => button.dataset.scrollNavKey).sort(), ['regionBottom', 'regionTop']);
    const top = controls().find(button => button.dataset.scrollNavKey === 'regionTop');
    const bottom = controls().find(button => button.dataset.scrollNavKey === 'regionBottom');
    owners.get('default').click(top);assertScroll(target, 0, 27);
    owners.get('prompt-shortcuts').click(bottom);assertScroll(target, 1420, 27);
    const programHost = toolbar.querySelector('[data-opendesk-chatgpt-jump-top="host"]');
    owners.get('default').dispose();
    owners.get('prompt-shortcuts').emit({type: 'childList', target: toolbar, addedNodes: [],
      removedNodes: [programHost]});
    owners.get('prompt-shortcuts').flush();
    assert.equal(sessions.get('prompt-shortcuts').isMounted(), true);
    assert.deepEqual(controls().map(button => button.dataset.scrollNavKey), ['regionTop', 'regionBottom']);
    const before = target.calls.length;
    owners.get('default').click(top);assert.equal(target.calls.length, before);
    owners.get('prompt-shortcuts').click(controls()[0]);assertScroll(target, 0, 27);
    owners.get('prompt-shortcuts').dispose();
    assert.equal(controls().length, 0);
    assert.deepEqual(main.calls, []);assert.deepEqual(root.calls, []);
  });
}

const answerTools = '[data-ai-answer-tools]';
const mindmapViewer = {'data-opendesk-chatgpt-mindmap': 'viewer'};

function dilMindmapReply() {
  const fixture = nativeMessages({assistant: true});
  const original = fixture.target;
  original.setAttribute('data-content-search-unit-key', 'turn:last:assistant');
  original.removeAttribute('data-chatgpt-search-unit-key');
  const content = element({parent: original, height: 1400});
  element({parent: original, attributes: {'data-conversation-role': 'assistant'}});
  element({parent: content, attributes: {'data-d-component': 'markdown'}});
  // Unlike a hidden SEARCH_TURN, the real DIL root stays rendered but shrinks
  // below the long-content threshold when its direct content DIV is concealed.
  const originalRect = original.getBoundingClientRect;
  original.getBoundingClientRect = () => {
    const box = originalRect();
    return content.style.display === 'none' ? {...box, height: 80, bottom: box.top + 80} : box;
  };
  function open() {
    content.style.display = 'none';
    content.setAttribute('aria-hidden', 'true');
    original.scrollHeight = 80;
    const viewer = element({tag: 'section', height: 250, contentTop: 0, attributes: mindmapViewer});
    // insert after the content DIV, before the assistant semantic marker.
    content.nextElementSibling.before(viewer);
    return viewer;
  }
  function close(viewer) {
    content.style.display = 'block';
    content.setAttribute('aria-hidden', 'false');
    original.scrollHeight = 1500;
    viewer.remove();
  }
  return {...fixture, original, content, open, close};
}

test('DIL concealed content keeps exact reply navigation live in mindmap, restore and reopen', t => {
  const f = dilMindmapReply();
  const {doc, view, toolbar, original, content, main, root, buttons} = f;
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win: view, owner,
    regionDirections: {top: true, bottom: true}});
  t.after(() => session.dispose());
  const host = toolbar.querySelector(jumpHostSelector);
  const group = host.parentElement;
  const [top, bottom] = host.shadowRoot.querySelectorAll('button');
  assert.equal(top.title, 'Back to start of this content');
  assert.equal(bottom.getAttribute('aria-label'), 'Go to end of this content');
  assert.equal(group, toolbar.lastElementChild);
  assert.deepEqual(toolbar.querySelectorAll('button'), buttons, 'native wrapper/button order unchanged');
  const peer = element({tag: 'span', attributes: {'data-opendesk-chatgpt-mindmap': 'button'}});
  conversation.mountAnswerTool(toolbar, peer);
  for (let cycle = 0; cycle < 2; cycle++) {
    const viewer = f.open();
    owner.emit({type: 'attributes', target: content, attributeName: 'style'});
    owner.flush();
    const binding = conversation.findRegionBindings(doc, view).find(item => item.header === toolbar);
    assert.equal(binding.answerRoot, original);
    assert.equal(binding.target, viewer);
    assert.equal(toolbar.querySelector(jumpHostSelector), host, 'mode changes keep one live host');
    const before = main.calls.length;
    owner.click(bottom);
    assert.equal(main.calls.length, before + 1);
    const box = viewer.getBoundingClientRect(), port = main.getBoundingClientRect();
    assert.equal(box.bottom, port.top + main.clientHeight - 12, 'end of the same visible viewer');
    owner.click(top);
    assert.equal(viewer.getBoundingClientRect().top, main.getBoundingClientRect().top + 12);
    for (let i = 0; i < 3; i++) {
      owner.emit({type: 'childList', target: group, addedNodes: [peer], removedNodes: []});
      owner.flush();session.refresh();
    }
    assert.equal(toolbar.querySelector(jumpHostSelector), host, 'peer observer delivery does not reparent');
    assert.equal(toolbar.querySelectorAll(answerTools).length, 1);
    assert.equal(toolbar.querySelectorAll(jumpHostSelector).length, 1);
    f.close(viewer);
    owner.emit({type: 'attributes', target: content, attributeName: 'style'});owner.flush();
    assert.equal(toolbar.querySelector(jumpHostSelector), host);
    assert.equal(conversation.findRegionBindings(doc, view).find(item => item.header === toolbar).target, original);
    owner.click(bottom);
    assert.equal(original.getBoundingClientRect().bottom, main.getBoundingClientRect().top + main.clientHeight - 12);
    owner.click(top);
    assert.equal(original.getBoundingClientRect().top, main.getBoundingClientRect().top + 72);
  }
  const clone = element({tag: 'span', parent: group,
    attributes: {'data-opendesk-chatgpt-jump-top': 'host'}});
  session.refresh();
  assert.equal(clone.isConnected, false, 'remove own inert clone only');
  assert.equal(peer.parentElement, group);
  assert.equal(toolbar.querySelector(jumpHostSelector), host);
  session.dispose();
  assert.equal(peer.parentElement, group, 'navigation disposal preserves independent mindmap host');
  assert.equal(toolbar.querySelectorAll(answerTools).length, 1);
  conversation.unmountAnswerTool(peer);
  assert.equal(toolbar.querySelectorAll(answerTools).length, 0);
  assert.deepEqual(root.calls, []);
});

test('mindmap mapping rejects nonadjacent, nested, duplicate, visible-original and cross-reply viewers', () => {
  for (const ambiguity of ['nonadjacent', 'nested', 'duplicate', 'visible-original', 'cross-reply', 'hidden-root']) {
    const f = dilMindmapReply();
    const viewer = f.open();
    if (ambiguity === 'nonadjacent') viewer.before(element());
    if (ambiguity === 'nested') f.content.append(viewer);
    if (ambiguity === 'duplicate') element({tag: 'section', parent: f.original, attributes: mindmapViewer});
    if (ambiguity === 'visible-original') {
      f.content.style.display = 'block';f.content.setAttribute('aria-hidden', 'false');
    }
    if (ambiguity === 'cross-reply') f.user.append(viewer);
    if (ambiguity === 'hidden-root') f.original.setAttribute('aria-hidden', 'true');
    assert.equal(conversation.findRegionBindings(f.doc, f.view).some(item => item.header === f.toolbar), false,
      ambiguity);
  }
});

test('answer tool group stays left aligned, moves own host and unmounts only empty groups', () => {
  const {doc} = environment();
  const bars = ['flex', 'inline-flex'].map(display => {
    const bar = element({parent: doc.body});bar.style.display = display;
    nativeMessageActions(bar, ['Copy', 'Retry']);
    return bar;
  });
  const host = doc.createElement('span'), peer = doc.createElement('span');
  const group = conversation.mountAnswerTool(bars[0], host);
  assert.equal(group.hasAttribute('data-ai-answer-tools'), true);
  assert.equal(group.hasAttribute('data-opendesk-chatgpt-answer-tools'), false);
  conversation.mountAnswerTool(bars[0], peer);
  assert.equal(group, bars[0].lastElementChild);
  assert.equal(group.style.marginInlineStart, '0px');
  assert.equal(group.style.marginInlineEnd, 'auto');
  assert.equal(group.style.justifyContent, 'flex-start');
  assert.match(group.style.cssText, /border-radius:12px/);
  assert.equal(conversation.mountAnswerTool(bars[0], host), group);
  assert.deepEqual(group.children, [host, peer]);
  const next = conversation.mountAnswerTool(bars[1], host);
  assert.deepEqual(group.children, [peer]);
  conversation.unmountAnswerTool(host);
  assert.equal(next.isConnected, false);
  assert.equal(peer.parentElement, group);
  conversation.unmountAnswerTool(peer);
  assert.equal(group.isConnected, false);
});

test('mounting navigation left aligns an existing peer group without replacing it', () => {
  const {doc} = environment();
  const bar = element({parent: doc.body});bar.style.display = 'flex';
  const native = element({tag: 'button', parent: bar});
  const group = element({tag: 'span', parent: bar,
    attributes: {'data-ai-answer-tools': ''}});
  group.style.marginInlineStart = 'auto';
  const peer = element({tag: 'span', parent: group,
    attributes: {'data-opendesk-chatgpt-mindmap': 'button'}});
  const host = doc.createElement('span');host.setAttribute('data-opendesk-chatgpt-jump-top', 'host');
  assert.equal(conversation.mountAnswerTool(bar, host), group);
  assert.equal(group.style.marginInlineStart, '0px');
  assert.equal(group.style.marginInlineEnd, 'auto');
  assert.equal(group.style.justifyContent, 'flex-start');
  assert.deepEqual(group.children, [host, peer]);
  assert.equal(bar.children[0], native);
  conversation.unmountAnswerTool(host);
  assert.deepEqual(group.children, [peer]);
});

test('navigation adopts a legacy mindmap group and preserves it through retirement', () => {
  const {doc} = environment();
  const bar = element({parent: doc.body});
  const group = element({tag: 'span', parent: bar,
    attributes: {'data-opendesk-chatgpt-answer-tools': ''}});
  group.style.marginInlineStart = 'auto';
  const peer = element({tag: 'span', parent: group,
    attributes: {'data-opendesk-chatgpt-mindmap': 'button'}});
  const host = doc.createElement('span');host.setAttribute('data-opendesk-chatgpt-jump-top', 'host');
  assert.equal(conversation.mountAnswerTool(bar, host), group);
  assert.equal(group.hasAttribute('data-ai-answer-tools'), true);
  assert.equal(group.style.marginInlineStart, '0px');
  assert.equal(group.style.marginInlineEnd, 'auto');
  assert.deepEqual(group.children, [host, peer]);
  conversation.unmountAnswerTool(host);
  assert.equal(peer.parentElement, group);
  assert.equal(group.isConnected, true);
});

test('a late legacy mindmap joins navigation without leaving two shared backgrounds', () => {
  const {doc} = environment(), bar = element({parent: doc.body});
  const host = doc.createElement('span');host.setAttribute('data-opendesk-chatgpt-jump-top', 'host');
  const original = conversation.mountAnswerTool(bar, host);
  const group = element({tag: 'span', parent: bar,
    attributes: {'data-opendesk-chatgpt-answer-tools': ''}});
  const peer = element({tag: 'span', parent: group,
    attributes: {'data-opendesk-chatgpt-mindmap': 'button'}});
  assert.equal(conversation.mountAnswerTool(bar, host), group);
  assert.deepEqual(group.children, [host, peer]);
  assert.equal(original.isConnected, false);
  assert.equal(bar.querySelectorAll('[data-ai-answer-tools]').length, 1);
  conversation.unmountAnswerTool(host);
  assert.equal(peer.parentElement, group);
});

test('late legacy merging never moves another child out of the navigation group', () => {
  const {doc} = environment(), bar = element({parent: doc.body});
  const host = doc.createElement('span');host.setAttribute('data-opendesk-chatgpt-jump-top', 'host');
  const original = conversation.mountAnswerTool(bar, host);
  const extra = element({tag: 'button', parent: original});
  const group = element({tag: 'span', parent: bar,
    attributes: {'data-opendesk-chatgpt-answer-tools': ''}});
  element({tag: 'span', parent: group, attributes: {'data-opendesk-chatgpt-mindmap': 'button'}});
  assert.equal(conversation.mountAnswerTool(bar, host), null);
  assert.deepEqual(original.children, [host, extra]);
});


test('Scroll navigation alone owns the outer DIL footer and keeps a peer across refresh/dispose',t=>{
  const f=nativeMessages({assistant:true});
  const footer=element({parent:f.pair,attributes:{class:'turn-action-controls'}});
  footer.append(f.toolbar);
  // The minimal DOM fixture recognizes attribute selectors; model the real
  // browser's class-aware closest() for this one DIL footer contract.
  const closest=f.toolbar.closest.bind(f.toolbar);
  f.toolbar.closest=selector=>selector==='.turn-action-controls'?footer:closest(selector);
  const owner=observerOwner();
  const session=conversation.installJumpToTop({doc:f.doc,win:f.view,owner,
    regionDirections:{top:true,bottom:true}});
  t.after(()=>session.dispose());
  const group=footer.querySelector('[data-ai-answer-tools]');
  assert.ok(group,'scroll navigation independently created the background group');
  assert.equal(group.parentElement,footer);
  const host=group.querySelector('[data-opendesk-chatgpt-jump-top]');
  assert.ok(host?.isConnected);
  for(let i=0;i<4;i++){
    session.refresh();
    assert.equal(group.querySelector('[data-opendesk-chatgpt-jump-top]'),host,
      'refresh must not repeatedly replace a host mounted outside the native inner row');
  }
  const mindmap=element({tag:'span',attributes:{'data-opendesk-chatgpt-mindmap':'button'}});
  assert.equal(conversation.mountAnswerTool(footer,mindmap),group);
  assert.deepEqual(group.children,[host,mindmap]);
  session.dispose();
  assert.equal(mindmap.parentElement,group);
  assert.equal(group.isConnected,true);
  conversation.unmountAnswerTool(mindmap);
  assert.equal(group.isConnected,false);
  assert.equal(f.toolbar.querySelectorAll('button').length,3,'native actions remain intact');
});

test('mindmap transition and uncertain mapping retain disabled controls and restore the same host', t => {
  const f = dilMindmapReply();
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc: f.doc, win: f.view, owner,
    regionDirections: {top: true, bottom: true}});
  t.after(() => session.dispose());
  const host = f.toolbar.querySelector(jumpHostSelector);
  const group = host.parentElement;
  const background = group.style.cssText;
  const controls = host.shadowRoot.querySelectorAll('button');
  const peer = element({tag: 'span', attributes: {'data-opendesk-chatgpt-mindmap': 'button'}});
  conversation.mountAnswerTool(f.toolbar, peer);
  const assertRetained = disabled => {
    assert.equal(f.toolbar.querySelector(jumpHostSelector), host);
    assert.equal(host.parentElement, group);
    assert.equal(group.style.cssText, background);
    assert.deepEqual(group.children, [host, peer]);
    assert.equal(controls.length, 2);
    for (const button of controls) assert.equal(Boolean(button.disabled), disabled);
  };
  const assertNoScroll = () => {
    const before = [f.main.calls.length, f.root.calls.length, f.original.calls.length];
    controls.forEach(button => owner.click(button));
    assert.deepEqual([f.main.calls.length, f.root.calls.length, f.original.calls.length], before);
  };
  for (let cycle = 0; cycle < 2; cycle++) {
    const viewer = f.open();
    viewer.remove(); // concealment was delivered before viewer insertion
    f.original.scrollHeight = 1500; // stale/other layout height cannot revive hidden original content
    assertNoScroll(); // stale enabled controls must fail closed before refresh
    assertRetained(true);
    owner.emit({type: 'attributes', target: f.content, attributeName: 'style'});
    owner.flush();
    assertRetained(true);
    assertNoScroll();
    f.content.nextElementSibling.before(viewer);
    session.refresh();
    assertRetained(false);
    for (const ambiguity of ['duplicate', 'hidden', 'nonadjacent']) {
      let extra;
      if (ambiguity === 'duplicate') extra = element({parent: f.original, attributes: mindmapViewer});
      if (ambiguity === 'hidden') viewer.style.display = 'none';
      if (ambiguity === 'nonadjacent') {extra = element();viewer.before(extra);}
      assertNoScroll();
      session.refresh();
      assertRetained(true);
      assertNoScroll();
      extra?.remove();viewer.style.display = 'block';
      session.refresh();
      assertRetained(false);
    }
    viewer.remove(); // return also spans separate DOM deliveries
    session.refresh();
    assertRetained(true);
    f.close(viewer);
    owner.emit({type: 'attributes', target: f.content, attributeName: 'style'});
    owner.flush();
    assertRetained(false);
    owner.click(controls[1]);
    assert.equal(f.original.getBoundingClientRect().bottom,
      f.main.getBoundingClientRect().top + f.main.clientHeight - 12);
    owner.click(controls[0]);
    assert.equal(f.original.getBoundingClientRect().top, f.main.getBoundingClientRect().top + 72);
  }
  // A replaced native action wrapper must not inherit the old reply's controls.
  f.open();
  f.anchor.remove();
  session.refresh();
  assert.equal(host.isConnected, false);
  assertNoScroll();
  assert.equal(peer.parentElement, group);
});

test('answer navigation precedes mindmap for either mount order and refresh repairs order without remount', t => {
  for (const peerFirst of [true, false]) {
    const f = dilMindmapReply();
    const peer = element({tag: 'span', attributes: {'data-opendesk-chatgpt-mindmap': 'button'}});
    if (peerFirst) conversation.mountAnswerTool(f.toolbar, peer);
    const owner = observerOwner();
    const session = conversation.installJumpToTop({doc: f.doc, win: f.view, owner,
      regionDirections: {top: true, bottom: true}});
    t.after(() => session.dispose());
    if (!peerFirst) conversation.mountAnswerTool(f.toolbar, peer);
    const host = f.toolbar.querySelector(jumpHostSelector), group = peer.parentElement;
    assert.deepEqual(group.children, [host, peer]);
    group.append(host); // a later peer/layout delivery changed order
    f.toolbar.append(element()); // shared group also ceased to be last
    session.refresh();
    assert.equal(f.toolbar.querySelector(jumpHostSelector), host);
    assert.equal(f.toolbar.lastElementChild, group);
    assert.deepEqual(group.children, [host, peer]);
  }
});


test('new Scroll reply host keeps old Mind Map marker and yields immediately to old installed Page', t => {
  const {doc, view, main, toolbar} = nativeMessages({assistant: true});
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win: view, owner,
    regionDirections: {top: true, bottom: true}});
  t.after(() => owner.dispose());
  const modern = toolbar.querySelector('[data-opendesk-ai-scroll-navigation="reply"]');
  assert.ok(modern?.isConnected);
  assert.equal(modern.getAttribute('data-opendesk-chatgpt-jump-top'), 'host',
    'older installed Mind Map can still recognize its independent peer');
  assert.equal(conversation.legacyNavigationPresent(doc), false);
  const button = modern.shadowRoot.querySelector('button');
  const legacy = element({tag: 'span', parent: toolbar,
    attributes: {'data-opendesk-chatgpt-jump-top': 'host'}});
  legacy.attachShadow({mode: 'open'});
  element({tag: 'button', parent: legacy.shadowRoot});
  assert.equal(conversation.legacyNavigationPresent(doc), true);
  const moves = main.calls.length;
  owner.click(button);
  assert.equal(main.calls.length, moves, 'old installed navigator fences a stale new click');
  owner.emit({type: 'childList', target: toolbar, addedNodes: [legacy], removedNodes: []});
  assert.equal(modern.isConnected, false, 'new program withdraws without removing old peer');
  assert.equal(legacy.isConnected, true);
  legacy.remove();
  owner.emit({type: 'childList', target: toolbar, addedNodes: [], removedNodes: [legacy]});
  owner.flush();
  assert.equal(conversation.legacyNavigationPresent(doc), false);
  assert.equal(toolbar.querySelectorAll('[data-opendesk-ai-scroll-navigation="reply"]').length, 1);
  assert.equal(session.isMounted(), true, 'new navigator resumes only after old peer is gone');
});

test('two module-local Scroll owners use the first live same-key reply host', t => {
  const {doc, view, rows: [{toolbar}]} = controlledEditors();
  const incumbent = element({tag: 'span', parent: toolbar,
    attributes: {'data-opendesk-chatgpt-jump-top': 'host',
      'data-opendesk-ai-scroll-navigation': 'reply'}});
  incumbent.attachShadow({mode: 'open'});
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win: view, owner,
    regionDirections: {top: true, bottom: true}});
  t.after(() => owner.dispose());
  assert.equal(conversation.legacyNavigationPresent(doc), false);
  assert.equal(toolbar.querySelectorAll('[data-opendesk-ai-scroll-navigation="reply"]').length, 1,
    'second owner does not insert another live action bar');
  assert.equal(session.isMounted(), false);
  incumbent.remove();
  owner.emit({type: 'childList', target: toolbar, addedNodes: [], removedNodes: [incumbent]});
  owner.flush();
  assert.equal(session.isMounted(), true);
  assert.equal(toolbar.querySelectorAll('[data-opendesk-ai-scroll-navigation="reply"]').length, 1);
});

test('inert old lifecycle cannot hide new navigation; a real old button still wins', t => {
  const {doc, view, rows: [{toolbar}]} = controlledEditors();
  const lifecycle = element({tag: 'div', parent: doc.documentElement,
    attributes: {'data-opendesk-ui-owner': 'old-program',
      'data-od-id': 'opendesk.chatgpt-jump-top.lifecycle'}});
  assert.equal(conversation.legacyNavigationPresent(doc), false,
    'old hidden lifecycle is not an active navigation button');
  const owner = observerOwner();
  const session = conversation.installJumpToTop({doc, win: view, owner});
  t.after(() => owner.dispose());
  assert.equal(session.isMounted(), true);
  const old = element({tag: 'span', parent: toolbar,
    attributes: {'data-opendesk-chatgpt-jump-top': 'host'}});
  old.attachShadow({mode: 'open'});
  assert.equal(conversation.legacyNavigationPresent(doc), false,
    'empty old ShadowRoot is also inert');
  element({tag: 'button', parent: old.shadowRoot});
  assert.equal(conversation.legacyNavigationPresent(doc), true);
  owner.emit({type: 'childList', target: toolbar, addedNodes: [old], removedNodes: []});
  owner.flush();
  assert.equal(session.isMounted(), false);
  old.remove();
  owner.emit({type: 'childList', target: toolbar, addedNodes: [], removedNodes: [old]});
  owner.flush();
  assert.equal(session.isMounted(), true,
    'new navigator resumes without borrowing the old installation grant');
  lifecycle.remove();
});

test('R1.3.1 hidden old reply controls do not retain navigation ownership', () => {
  const {doc,toolbar}=nativeMessages({assistant:true});
  const old=element({tag:'span',parent:toolbar,
    attributes:{'data-opendesk-chatgpt-jump-top':'host'}});
  old.attachShadow({mode:'open'});
  const button=element({tag:'button',parent:old.shadowRoot});
  assert.equal(conversation.legacyNavigationPresent(doc),true);
  old.style.display='none';
  assert.equal(conversation.legacyNavigationPresent(doc),false);
  old.style.display='block';
  old.setAttribute('hidden','');
  assert.equal(conversation.legacyNavigationPresent(doc),false);
  old.removeAttribute('hidden');
  old.setAttribute('aria-hidden','true');
  assert.equal(conversation.legacyNavigationPresent(doc),false);
  old.removeAttribute('aria-hidden');
  button.style.visibility='hidden';
  assert.equal(conversation.legacyNavigationPresent(doc),false);
  button.style.visibility='visible';
  old.getBoundingClientRect=()=>({width:0,height:0});
  assert.equal(conversation.legacyNavigationPresent(doc),false);
});

test('conversation edge controls accept short real overflow but reject unrelated scrollports', () => {
  const {doc, view, main, target} = nativeMessages();
  main.scrollHeight = main.clientHeight + 40;
  main.scrollTop = 0;
  const turnSelector = '[data-content-search-unit-key]';
  const bound = conversation.findConversationNavigation(main, turnSelector, doc, view);
  assert.equal(bound?.scroller, main);
  assert.equal(conversation.jumpConversationEdge(main, turnSelector, 'bottom', doc, view), true);
  assert.equal(main.scrollTop, 40);
  assert.equal(conversation.jumpConversationEdge(main, turnSelector, 'top', doc, view), true);
  assert.equal(main.scrollTop, 0);
  const nested = element({tag: 'pre', parent: target, overflowY: 'auto',
    scrollHeight: 800, height: 150});
  assert.equal(conversation.findConversationNavigation(main, turnSelector, doc, view)?.scroller, main);
  assert.deepEqual(nested.calls, []);
});

test('recognized transcript retains disabled controls without any scroll range', () => {
  const {doc, view, root, main} = nativeMessages();
  main.scrollHeight=main.clientHeight;
  root.scrollHeight=root.clientHeight;
  main.scrollTop=0;
  root.scrollTop=0;
  const turns='[data-content-search-unit-key]';
  const navigation=conversation.findConversationNavigation(main,turns,doc,view);
  assert.equal(navigation?.scroller,main);
  assert.equal(conversation.jumpConversationEdge(main,turns,'top',doc,view),false);
  assert.equal(conversation.jumpConversationEdge(main,turns,'bottom',doc,view),false);
  assert.deepEqual(main.calls,[]);
  assert.deepEqual(root.calls,[]);
});

test('conversation rejects a transcript whose middle turn uses another scroll container', () => {
  const {doc,view,main}=region();
  const inner=element({parent:main,overflowY:'auto',scrollHeight:1500,height:300});
  element({parent:inner,attributes:{'data-testid':'conversation-turn-2'}});
  element({parent:main,attributes:{'data-testid':'conversation-turn-3'}});
  assert.ok(conversation.findConversationNavigation(main,'[data-testid^="conversation-turn-"]',doc,view)===null);
});


for (const position of [0, 1, 2]) {
  test('r6 rejects self-scrolling turn ' + (position + 1) + ' of three without moving the outer', () => {
    const {doc, view, main, target} = region();
    const turns = [target, ...[2, 3].map(index => element({parent: main,
      attributes: {'data-testid': 'conversation-turn-' + index}}))];
    const selected = turns[position];
    selected.style.overflowY = 'auto';
    selected.scrollHeight = selected.clientHeight + 600;
    const selector = '[data-testid^="conversation-turn-"]';
    assert.equal(conversation.findConversationNavigation(main, selector, doc, view) === null, true,
      'self-scrolling turn ' + (position + 1) + ' splits the transcript');
    for (const edge of ['top', 'bottom'])
      assert.equal(conversation.jumpConversationEdge(main, selector, edge, doc, view), false);
    assert.deepEqual(main.calls, []);
    assert.deepEqual(selected.calls, []);
  });
}

test('r6 ignores descendant code scrollports and non-scrolling self overflow', () => {
  const {doc, view, main, target} = region();
  const middle = element({parent: main, overflowY: 'auto', height: 300, scrollHeight: 300,
    attributes: {'data-testid': 'conversation-turn-2'}});
  element({parent: main, attributes: {'data-testid': 'conversation-turn-3'}});
  const code = element({tag: 'pre', parent: middle, overflowY: 'auto', height: 100, scrollHeight: 900});
  const selector = '[data-testid^="conversation-turn-"]';
  assert.equal(conversation.findConversationNavigation(main, selector, doc, view)?.scroller, main);
  assert.equal(conversation.jumpConversationEdge(main, selector, 'bottom', doc, view), true);
  assert.equal(main.scrollTop, main.scrollHeight - main.clientHeight);
  assert.deepEqual(code.calls, []);
  assert.deepEqual(target.calls, []);
});

test('r7 single turn uses its conversation ancestor and rejects its own scrollport',()=>{
  const {doc,view,main,target}=region();
  const selector='[data-testid^="conversation-turn-"]';
  assert.equal(conversation.findConversationNavigation(main,selector,doc,view)?.scroller,main);
  target.style.overflowY='auto';target.scrollHeight=target.clientHeight+600;
  assert.equal(conversation.findConversationNavigation(main,selector,doc,view),null);
  assert.equal(conversation.jumpConversationEdge(main,selector,'bottom',doc,view),false);
  assert.deepEqual(main.calls,[]);assert.deepEqual(target.calls,[]);
});

test('region flags remove existing controls independently without removing Mind Map',t=>{
  const f=nativeMessages({assistant:true}),owner=observerOwner();
  let flags={};
  const session=conversation.installJumpToTop({doc:f.doc,win:f.view,owner,
    regionDirections:{top:true,bottom:true},conversationDirections:{top:false,bottom:false},
    resolveNavigation:()=>flags});
  t.after(()=>session.dispose());
  const host=()=>f.doc.querySelector('[data-opendesk-ai-scroll-navigation="reply"]');
  const peer=element({tag:'span',attributes:{'data-opendesk-chatgpt-mindmap':'button'}});
  conversation.mountAnswerTool(f.toolbar,peer);
  for(const regionTop of [false,true])for(const regionBottom of [false,true]){
    flags={regionTop,regionBottom};session.refresh();
    assert.deepEqual(host()?.shadowRoot.querySelectorAll('button').map(node=>node.dataset.scrollNavKey)||[],
      [...(regionTop?['regionTop']:[]),...(regionBottom?['regionBottom']:[])]);
    assert.equal(peer.isConnected,true);
  }
});
