import assert from 'node:assert/strict';
import test from 'node:test';
import {compileRuleSteps, effectiveRules, LIMITS, normalizeConfig} from '../src/rules.js';
import {createDomModifier} from '../src/page/dom.js';
import {config, domFixture, rule} from './dom-fixture.mjs';

function fixture(t, markup) {
  const f = domFixture(t, markup);
  const engine = createDomModifier({...f, textLimit: LIMITS.text, outputLimit: LIMITS.output});
  return {...f, engine, async apply(policy) {
    engine.setTransform(compileRuleSteps(effectiveRules(normalizeConfig(policy), f.win.location.hostname)));
    return f.drain();
  }, async dispose() {
    const closed = engine.dispose();
    await f.drain();
    await closed;
  }};
}

test('ordered rules recompute from each original when edited, disabled, reordered or deleted', async t => {
  const f = fixture(t, '<main>Apple <b>Apple</b> OpenAI</main>');
  const node = f.$('b').firstChild;
  const first = rule('Apple', 'Google');
  const second = rule('Google', 'OpenAI', 1);
  await f.apply(config(second, first));
  assert.equal(f.$('main').textContent, 'OpenAI OpenAI OpenAI');
  assert.equal(f.$('b').firstChild, node);

  await f.apply(config(first, {...second, enabled: false}));
  assert.equal(f.$('main').textContent, 'Google Google OpenAI');
  await f.apply(config({...first, replace: 'Pear'}, second));
  assert.equal(f.$('main').textContent, 'Pear Pear OpenAI');
  await f.apply(config({...first, order: 1}, {...second, order: 0}));
  assert.equal(f.$('main').textContent, 'Google Google OpenAI');
  await f.apply(config(second));
  assert.equal(f.$('main').textContent, 'Apple Apple OpenAI');
  await f.apply(config(first, second));
  await f.dispose();
  assert.equal(f.$('main').textContent, 'Apple Apple OpenAI');
});

test('replacements are plain text and do not touch controls, editors, extension UI or shadow DOM', async t => {
  const f = fixture(t, '<main><p id="normal" title="Apple">Apple</p><input value="Apple"><textarea>Apple</textarea>' +
    '<button>Apple</button><select><option>Apple</option></select><section contenteditable><span>Apple</span></section>' +
    '<div tabindex="0" onkeydown="return false">Apple</div><div onpointerdown="return false">Apple</div>' +
    '<div role="textbox">Apple</div><div class="cm-editor">Apple</div>' +
    '<div data-opendesk-ui-owner="managed">Apple</div><div data-opendesk-toc-root>Apple</div>' +
    '<script>Apple</script><style>Apple</style><template>Apple</template><div id="shadow"></div></main>');
  const closed = f.$('#shadow').attachShadow({mode: 'closed'});
  closed.textContent = 'Apple';
  const characters = '<img src=x onerror=alert(1)> $1';
  await f.apply(config(rule('Apple', characters)));
  assert.equal(f.$('#normal').firstChild.data, characters);
  assert.equal(f.$('#normal').childElementCount, 0);
  assert.equal(f.$('#normal').getAttribute('title'), 'Apple');
  assert.equal(f.$('input').value, 'Apple');
  assert.equal(f.$('textarea').value, 'Apple');
  assert.equal(f.$('template').content.textContent, 'Apple');
  assert.equal(closed.textContent, 'Apple');
  for (const selector of ['button', 'select', 'section', '[contenteditable]', '[onkeydown]', '[onpointerdown]', '[role]', '.cm-editor',
    '[data-opendesk-ui-owner]', '[data-opendesk-toc-root]', 'script', 'style']) {
    assert.equal(f.$(selector).textContent, 'Apple', selector);
  }
  await f.dispose();
});

test('exclusion attribute changes restore or reapply only in their affected subtree', async t => {
  const f = fixture(t, '<main><div id="scope" tabindex="0"><a id="link">Apple</a></div><p>Untouched</p></main>');
  const transform = compileRuleSteps([rule('Apple', 'Pear')]);
  const seen = [];
  f.engine.setTransform(text => { seen.push(text); return transform(text); });
  await f.drain();
  const scope = f.$('#scope'), link = f.$('#link');
  assert.equal(link.textContent, 'Pear');
  seen.length = 0;

  for (const [node, name, value] of [[scope, 'contenteditable', 'plaintext-only'],
    [scope, 'role', 'button'], [scope, 'role', 'scrollbar'], [scope, 'role', 'gridcell'],
    [scope, 'class', 'theme ProseMirror'],
    [scope, 'data-opendesk-ui-owner', 'owner'], [scope, 'onclick', 'return false'],
    ...['onkeydown', 'onkeypress', 'onkeyup', 'onpointerdown'].map(name => [scope, name, 'return false']),
    [link, 'href', '#target']]) {
    node.setAttribute(name, value);
    await f.drain();
    assert.equal(link.textContent, 'Apple', name);
    node.removeAttribute(name);
    await f.drain();
    assert.equal(link.textContent, 'Pear', name);
  }
  assert.deepEqual(seen, Array(12).fill('Apple'));
  scope.className = 'unrelated layout classes';
  scope.setAttribute('aria-label', 'Apple');
  assert.equal(await f.drain(), 0);
  await f.dispose();
});

test('observes streaming, SPA, characterData and body replacement without reacting to its own writes', async t => {
  const f = fixture(t, '<main><p id="live">A</p><aside>Outside</aside></main>');
  const transform = compileRuleSteps([rule('A', 'AA')]);
  const input = [];
  f.engine.setTransform(text => { input.push(text); return transform(text); });
  await f.drain();
  const live = f.$('#live');
  assert.equal(live.textContent, 'AA');
  assert.equal(await f.drain(), 0);
  input.length = 0;

  live.firstChild.data = 'New A';
  await f.drain();
  assert.equal(live.textContent, 'New AA');
  assert.deepEqual(input, ['New A']);
  live.replaceChildren(f.doc.createTextNode('Rendered A'));
  await f.drain();
  assert.equal(live.textContent, 'Rendered AA');
  f.win.history.pushState({}, '', '/route');
  live.innerHTML = '<i>Route A</i><span>More A</span>';
  await f.drain();
  assert.equal(live.textContent, 'Route AAMore AA');
  const feed = f.doc.createElement('section');
  f.$('main').append(feed);
  for (let page = 1; page <= 3; page++) {
    feed.insertAdjacentHTML('beforeend', '<p>Item A</p>');
    await f.drain();
    assert.equal(feed.querySelectorAll('p').length, page);
    assert.equal(feed.lastChild.textContent, 'Item AA');
  }
  assert(!input.includes('Outside'));

  const oldBody = f.doc.body, newBody = f.doc.createElement('body');
  newBody.innerHTML = '<main>Replacement A</main>';
  oldBody.replaceWith(newBody);
  await f.drain();
  assert.equal(f.$('main').textContent, 'Replacement AA');
  assert.equal(oldBody.querySelector('i').textContent, 'Route A');
  assert.equal(await f.drain(), 0);
  await f.dispose();
  assert.equal(f.$('main').textContent, 'Replacement A');
});

test('restoring preserves new website writes even before MutationObserver delivery', async t => {
  const f = fixture(t, '<p id="latest">Apple</p><p id="same">Apple</p><p id="returned">Apple</p>');
  await f.apply(config(rule('Apple', 'Pear')));
  f.$('#latest').firstChild.data = 'Website wrote Plum';
  f.$('#same').firstChild.data = 'Pear'; // Same-data assignment is ambiguous.
  f.$('#returned').firstChild.data = 'Intermediate';
  f.$('#returned').firstChild.data = 'Pear'; // The observed old non-Pear value proves there was a change.
  await f.dispose();
  assert.equal(f.$('#latest').textContent, 'Website wrote Plum');
  assert.equal(f.$('#same').textContent, 'Apple');
  assert.equal(f.$('#returned').textContent, 'Pear');
});

test('removed nodes restore and forget their baseline; moving a node retains source only while owned', async t => {
  const f = fixture(t, '<main><section><p>Apple</p></section><div contenteditable></div></main>');
  await f.apply(config(rule('Apple', 'Pear')));
  const p = f.$('p'), node = p.firstChild;
  f.$('[contenteditable]').append(p);
  await f.drain();
  assert.equal(node.data, 'Apple');
  f.$('section').append(p);
  await f.drain();
  assert.equal(node.data, 'Pear');
  p.remove();
  await f.drain();
  assert.equal(node.data, 'Apple');
  node.data = 'New Apple';
  f.$('section').append(p);
  await f.drain();
  assert.equal(node.data, 'New Pear');
  p.remove();
  node.data = 'Site edits detached content';
  await f.drain();
  await f.dispose();
  assert.equal(node.data, 'Site edits detached content');
});

test('large renders yield between turns and eventually reconcile overflow without losing removed originals', async t => {
  const f = fixture(t, '<main><div id="old">Apple</div></main>');
  await f.apply(config(rule('Apple', 'Pear')));
  const old = f.$('#old');
  const feed = f.$('main');
  const added = Array.from({length: 850}, () => {
    const row = f.doc.createElement('p');
    row.textContent = 'Apple';
    return row;
  });
  old.remove();
  feed.append(...added);
  assert.equal(await f.turn(), true);
  assert.equal(old.textContent, 'Apple');
  assert(added.some(row => row.textContent === 'Apple'), 'one turn should not walk the whole render');
  const target = added[0];
  target.firstChild.data = 'New Apple';
  await f.drain();
  assert.equal(target.textContent, 'New Pear');
  assert.equal(added.filter(row => row.textContent === 'Pear').length, added.length - 1);
  const closing = f.engine.dispose();
  let finished = false;
  void closing.then(() => { finished = true; });
  await Promise.resolve();
  assert.equal(finished, false, 'large cleanup also yields between turns');
  await f.drain();
  await closing;
  assert.equal(target.textContent, 'New Apple');
  assert.equal(added.filter(row => row.textContent === 'Apple').length, added.length - 1);
});

test('pausing preserves a website rewrite after a childList record exceeds the node budget', async t => {
  const f = fixture(t, '<main><p>Apple</p><p>Apple</p></main>');
  const [rewritten, untouched] = [...f.doc.querySelectorAll('p')].map(p => p.firstChild);
  await f.apply(config(rule('Apple', 'Pear')));
  f.$('main').append(...Array.from({length: 850}, () => f.doc.createElement('i')));
  rewritten.data = 'Intermediate';
  rewritten.data = 'Pear';
  await Promise.resolve(); // Deliver the overflow and rewrite in the same observer callback.

  f.engine.setTransform(null);
  await f.drain();
  assert.equal(rewritten.data, 'Pear');
  assert.equal(untouched.data, 'Apple');
  assert.equal(f.timers.size, 0);
  await f.dispose();
});

test('a rule change waits for sliced ownership audits, including batches delivered between turns', async t => {
  const f = fixture(t, '<main><p>Apple</p><p>Apple</p><p>Apple</p><span>x</span></main>');
  const [rewritten, later, untouched] = [...f.doc.querySelectorAll('p')].map(p => p.firstChild);
  await f.apply(config(rule('Apple', 'Pear')));
  const noise = f.$('span').firstChild;
  for (let n = 0; n < 850; n++) noise.data = String(n);
  rewritten.data = 'Intermediate';
  rewritten.data = 'Pear';
  f.engine.setTransform(compileRuleSteps([rule('Apple', 'Plum')]));

  assert.equal(await f.turn(), true);
  assert.equal(untouched.data, 'Pear', 'no sweep or scan writes while the overflow tail is still pending');
  later.data = 'Intermediate';
  later.data = 'Pear';
  await f.drain();
  assert.equal(rewritten.data, 'Pear');
  assert.equal(later.data, 'Pear');
  assert.equal(untouched.data, 'Plum');
  await f.dispose();
  assert.equal(untouched.data, 'Apple');
});

test('a flood of structural changes keeps ownership and still restores on pause', async t => {
  const f = fixture(t, '<main><p>Apple</p><section></section></main>');
  await f.apply(config(rule('Apple', 'Pear')));
  const section = f.$('section');
  for (let n = 0; n < 4500; n++) {
    section.append(f.doc.createElement('i'));
    section.lastChild.remove();
  }
  section.append('Apple');
  await f.drain();
  assert.equal(f.engine.overloaded(), false);
  assert.equal(section.textContent, 'Pear', 'the scan finds content beyond the overflow');
  f.engine.setTransform(null);
  await f.drain();
  assert.equal(section.textContent, 'Apple');
  assert.equal(f.$('p').textContent, 'Apple');
  await f.dispose();
});

test('a scan with no body goes idle and processes a body inserted later', async t => {
  const f = fixture(t);
  const body = f.doc.body;
  body.remove();
  await f.apply(config(rule('Apple', 'Pear')));
  assert.equal(f.timers.size, 0);
  assert.equal(body.textContent, 'Apple');
  f.doc.documentElement.append(body);
  await f.drain();
  assert.equal(body.textContent, 'Pear');
  await f.dispose();
  assert.equal(body.textContent, 'Apple');
});

test('slices a long rule chain, commits a whole node once and drops work for obsolete input or rules', async t => {
  const f = fixture(t);
  const node = f.$('main').firstChild;
  node.data = 'x'.repeat(LIMITS.text);
  const rules = Array.from({length: 8}, (_, i) => rule('x?'.repeat(30) + 'x', i === 7 ? 'z' : '$&', i, {matchType: 'regex'}));
  f.engine.setTransform(compileRuleSteps(rules));
  assert(await f.turn());
  assert.equal(node.data, 'x'.repeat(LIMITS.text), 'intermediate rules must not publish');
  node.data = 'Website Apple';
  f.engine.setTransform(compileRuleSteps([rule('Apple', 'Pear')]));
  await f.drain();
  assert.equal(node.data, 'Website Pear');
  await f.dispose();
  assert.equal(node.data, 'Website Apple');
});

test('fails closed when the audit safety cap cannot establish ownership', async t => {
  const f = fixture(t, '<main><p>Apple</p><p>Apple</p></main>');
  await f.apply(config(rule('Apple', 'Pear')));
  const [node, later] = [...f.doc.querySelectorAll('p')].map(p => p.firstChild);
  for (let n = 0; n < 9000; n++) node.data = n % 2 ? 'Pear' : 'Other';
  f.engine.setTransform(null);
  await f.drain();
  assert.equal(f.engine.overloaded(), true);
  assert.equal(node.data, 'Pear', 'unverifiable ownership must not restore a stale baseline');
  later.data = 'Apple';
  await f.apply(config(rule('Apple', 'Plum')));
  assert.equal(later.data, 'Apple', 'the document cannot resume writing after an incomplete audit');
  await f.dispose();
});

test('oversized original nodes stay untouched; bounded expanded output can still restore', async t => {
  const f = fixture(t, '<p id="oversized"></p><p id="expand"></p>');
  const oversized = 'A'.repeat(LIMITS.text + 1);
  const original = 'A'.repeat(LIMITS.text);
  f.$('#oversized').textContent = oversized;
  f.$('#expand').textContent = original;
  await f.apply(config(rule('A', 'BC')));
  assert.equal(f.$('#oversized').textContent, oversized);
  assert.equal(f.$('#expand').textContent, 'BC'.repeat(LIMITS.text));
  await f.dispose();
  assert.equal(f.$('#expand').textContent, original);
});

test('detaching a subtree larger than one turn restores its last owned text', async t => {
  const f = fixture(t, '<main><section><p>Apple</p>' + '<span>Plain</span>'.repeat(700) + '<p>Apple</p></section></main>');
  await f.apply(config(rule('Apple', 'Pear')));
  const section = f.$('section');
  const tail = section.lastChild.firstChild;
  assert.equal(tail.data, 'Pear');
  section.remove();
  await f.drain();
  assert.equal(tail.data, 'Apple');
  tail.data = 'Site changed detached Apple';
  f.$('main').append(tail);
  await f.drain();
  assert.equal(tail.data, 'Site changed detached Pear');
  await f.dispose();
  assert.equal(tail.data, 'Site changed detached Apple');
});
