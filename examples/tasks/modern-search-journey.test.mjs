import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {runInNewContext} from 'node:vm';
import {JSDOM} from 'jsdom';
import {compileTaskSourceParams} from '../../scripts/compile-task-param-items.mjs';
import {createDemoHttpServer} from './http-test-server.mjs';
import {createSearchJourneyFixture} from './modern-search-journey-fixture.mjs';

const source = await readFile(new URL('./modern-search-journey-draft.js', import.meta.url), 'utf8');
const origin = 'http://127.0.0.1:43111';
const id = '11111111-2222-4333-8444-555555555555';
const otherId = '66666666-2222-4333-8444-555555555555';
const start = origin + '/journeys/search?s=' + id;
const defaults = {query:'云控', targetTitle:'云控发布指南', maxPages:2, testSession:id};
const timeout = () => Object.assign(Error('timed out'), {code:'E_TIMEOUT'});

// Call the existing Lab request listener in-process. No sockets, browser, or page scripts.
function labRequest(server, url, method = 'GET', host = new URL(url).host) {
  const target = new URL(url);
  return new Promise(resolve => {
    const headers = {};
    let status;
    server.emit('request', {method, url:target.pathname + target.search, headers:{host}}, {
      setHeader: (key, value) => { headers[key] = value; },
      writeHead: code => { status = code; },
      end: body => resolve({status, body:String(body ?? ''), location:headers.Location})
    });
  });
}

async function setup({scenario = 'normal', afterAction, startUrl = start, transform = value => value} = {}) {
  const fixture = createSearchJourneyFixture([{id, scenario}, {id:otherId}]);
  const server = createDemoHttpServer({searchFixture:fixture});
  let html;
  let url;
  let clock = 0;
  const actions = [];
  const locatorsRead = [];
  const windows = [];
  async function navigate(target) {
    const response = await labRequest(server, target);
    if (response.status === 303) return navigate(new URL(response.location, target).href);
    const dom = new JSDOM(transform(response.body, target), {url:target});
    windows.push(dom.window);
    html = dom.window.document;
    url = target;
  }
  await navigate(startUrl);

  function locator(select) {
    const original = html;
    const all = () => {
      assert.equal(html, original, 'Locator must be recreated after navigation');
      locatorsRead.push(url);
      return select();
    };
    const single = () => {
      const nodes = all();
      assert.equal(nodes.length, 1);
      return nodes[0];
    };
    const scoped = selector => () => all().flatMap(node => [...node.querySelectorAll(selector)]);
    const visible = node => Boolean(node && !node.closest('[hidden]'));
    return {
      locator: selector => locator(scoped(selector)),
      nth: index => locator(() => all().slice(index, index + 1)),
      getByLabel: (name, opts) => {
        assert.equal(opts.exact, true);
        return locator(() => scoped('label')().filter(node => node.textContent === name).map(node => node.control));
      },
      getByRole: (role, {name, exact}) => {
        assert.equal(exact, true);
        return locator(() => scoped({link:'a[href]', button:'button', heading:'h1'}[role])()
          .filter(node => node.textContent === name));
      },
      count: async () => all().length,
      getAttribute: async name => single().getAttribute(name),
      textContent: async () => single().textContent,
      isVisible: async () => visible(all()[0]),
      inputValue: async () => single().value,
      waitFor: async ({timeout:ms, state}) => {
        assert.ok(ms > 0 && ms <= 10000);
        assert.equal(state, 'visible');
        if (!visible(all()[0])) throw timeout();
      },
      fill: async (value, {timeout:ms}) => {
        assert.ok(ms > 0 && ms <= 10000);
        single().value = value;
        actions.push({kind:'fill', timeout:ms});
      },
      click: async ({timeout:ms, waitUntil}) => {
        assert.ok(ms > 0 && ms <= 10000);
        assert.equal(waitUntil, 'domcontentloaded');
        const node = single();
        const target = new URL(node.form?.action ?? node.href);
        if (node.form) target.search = new URLSearchParams(new html.defaultView.FormData(node.form));
        assert.equal(target.origin, origin);
        actions.push({kind:'click', target:target.href, timeout:ms});
        await navigate(target.href);
        await afterAction?.(target, {setUrl: value => { url = value; }, setClock: value => { clock = value; }});
      }
    };
  }
  return {
    actions, locatorsRead, fixture, server,
    async run(params = defaults) {
      const page = {
        url: async () => url,
        locator: selector => locator(() => [...html.querySelectorAll(selector)]),
        getByRole: (...args) => locator(() => [html]).getByRole(...args)
      };
      try {
        const result = await runInNewContext(source + '\nmain()', {page, params, URL, setTimeout, clearTimeout,
          performance:{now:() => clock}});
        return structuredClone(result);
      } finally {
        windows.forEach(window => window.close());
      }
    }
  };
}

function checkActions(lab, counts, result) {
  const events = lab.fixture.snapshot(id);
  assert.deepEqual(Object.values(events.at(-1).counts), counts);
  assert.equal(lab.actions.filter(action => action.kind === 'click').length, counts.reduce((a, b) => a + b));
  assert.deepEqual(events.map(event => event.sequence), events.map((_, index) => index + 1));
  const byInstance = new Map(events.filter(event => event.documentInstance).map(event => [event.documentInstance, event]));
  assert.equal(byInstance.size, events.filter(event => event.documentInstance).length);
  for (const doc of result.documents) {
    const event = byInstance.get(doc.documentInstance);
    assert.equal(event?.kind, doc.kind);
    assert.equal(event?.sessionId, result.testSession);
    assert.equal(event?.route, new URL(doc.url).pathname);
  }
}

test('candidate parameter header compiles and the second-page 202 is verified once', async () => {
  const schema = compileTaskSourceParams(source).paramsSchema;
  assert.deepEqual(Object.keys(schema.properties), Object.keys(defaults));
  const lab = await setup();
  const result = await lab.run();
  assert.equal(result.status, 'found');
  assert.equal(result.pagesChecked, 2);
  assert.equal(result.title, defaults.targetTitle);
  assert.equal(result.recordId, '202');
  assert.equal(new URL(result.detailUrl).pathname, '/journeys/apps/202');
  assert.deepEqual(result.pages.map(page => page.cardIds), [['101','102'], ['201','202']]);
  checkActions(lab, [1,1,1], result);
  for (const action of lab.actions.filter(action => action.kind === 'click')) {
    assert.equal((await labRequest(lab.server, action.target)).status, 409);
  }
  checkActions(lab, [1,1,1], result);
});

for (const [name, options, params, status, pages, counts] of [
  ['two pages no match', {}, {...defaults, targetTitle:'云控离线指南'}, 'no-match', 2, [1,1,0]],
  ['two empty pages no match', {}, {...defaults, query:'没有相关条目'}, 'no-match', 2, [1,1,0]],
  ['one page capped', {}, {...defaults, maxPages:1}, 'no-match', 1, [1,0,0]],
  ['second page login', {scenario:'login'}, defaults, 'login-required', 1, [1,1,0]],
  ['duplicate titles', {scenario:'ambiguous'}, defaults, 'ambiguous', 2, [1,1,0]],
  ['cross-origin href', {scenario:'external-link'}, defaults, 'unexpected-target', 2, [1,1,0]],
  ['missing second-page results', {scenario:'missing-results'}, defaults, 'timeout', 1, [1,1,0]],
  ['unconfirmed second-page click', {afterAction(target) { if (target.pathname.endsWith('/page/2')) throw timeout(); }},
    defaults, 'action-unconfirmed', 1, [1,1,0]],
  ['cross-origin detail handoff', {afterAction(target, {setUrl}) {
    if (target.pathname.endsWith('/202')) setUrl('http://localhost:43111/journeys/apps/202');
  }}, defaults, 'unexpected-target', 2, [1,1,1]]
]) {
  test(name, async () => {
    const lab = await setup(options);
    const result = await lab.run(params);
    assert.equal(result.status, status);
    assert.equal(result.pagesChecked, pages);
    checkActions(lab, counts, result);
    if (status === 'login-required') assert.equal(new URL(result.recoveryUrl).pathname, '/journeys/login');
    assert.ok(lab.locatorsRead.every(url => new URL(url).origin === origin));
  });
}

test('malformed parameters, mismatched sessions and invalid request origins create zero actions', async () => {
  const lab = await setup();
  await assert.rejects(lab.run({...defaults, url:start}), /Invalid search journey parameters/);
  const other = await setup();
  await assert.rejects(other.run({...defaults, maxPages:'2'}), /Invalid search journey parameters/);
  const wrong = await setup({transform: body => body.replace('data-session="' + id, 'data-session="' + otherId)});
  await assert.rejects(wrong.run(), /document identity mismatch/);
  assert.deepEqual(wrong.actions, []);
  const startDoc = lab.fixture.snapshot(id)[0].documentInstance;
  const submit = origin + '/journeys/search/results?' + new URLSearchParams({s:otherId, from:startDoc, q:'云控'});
  assert.equal((await labRequest(lab.server, submit)).status, 409);
  assert.equal((await labRequest(lab.server, start, 'GET', 'localhost:43111')).status, 403);
  assert.equal((await labRequest(lab.server, start + '&s=' + otherId)).status, 400);
  assert.equal((await labRequest(lab.server, start.replace(id, 'unregistered'))).status, 404);
  assert.deepEqual(lab.actions, []);
  assert.deepEqual(lab.fixture.snapshot(otherId), []);
  assert.deepEqual(lab.fixture.snapshot(id)[0].counts, {search:0, next:0, detail:0});
});

test('existing Lab HTML, HTTP status and JSON endpoints still work without session registration', async () => {
  const server = createDemoHttpServer();
  const landing = await labRequest(server, origin + '/demo-form.html');
  assert.equal(landing.status, 200);
  assert.ok(landing.body.includes('id="lab-workflow-search-link" href="./workflow-search.html"'));
  const json = await labRequest(server, origin + '/request-sample.json');
  assert.equal(JSON.parse(json.body).source, 'opendesk-browser-local-fixture');
  assert.equal((await labRequest(server, origin + '/__test__/status?code=418')).status, 418);
  assert.equal((await labRequest(server, start)).status, 404);
});

test('one global budget shrinks subsequent actions and stops further operations at 30 seconds', async () => {
  const lab = await setup({afterAction(target, {setClock}) {
    if (target.pathname.endsWith('/results')) setClock(26000);
    if (target.pathname.endsWith('/page/2')) setClock(30000);
  }});
  const result = await lab.run();
  assert.equal(result.status, 'timeout');
  assert.equal(result.pagesChecked, 1);
  assert.equal(lab.actions.at(-1).timeout, 4000);
  checkActions(lab, [1,1,0], result);
});

test('a 202 navigation with a wrong visible record cannot report a hit', async () => {
  const lab = await setup({transform: body => body.replace('id="record-id">202', 'id="record-id">102')});
  await assert.rejects(lab.run(), /detail verification failed/);
  assert.deepEqual(lab.fixture.snapshot(id).at(-1).counts, {search:1, next:1, detail:1});
});
