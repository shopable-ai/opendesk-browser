// Controller draft for the Lab's /journeys/search?s=<registered testSession> only.
// Candidate review scope: siteOrigins ["http://127.0.0.1:43111"], permissions ["page.automation"], 30-second run.
// testSession comes from the Lab owner. Use a fresh registered session for each intentional run.
// ==OpenDeskParams==
// @version 1
// @param text query "搜索关键词" required minLength=1 maxLength=60
// @param text targetTitle "精确标题" required minLength=1 maxLength=60
// @param number maxPages "最多页数" required min=1 max=2
// @param text testSession "测试会话" required minLength=36 maxLength=36
// ==/OpenDeskParams==

async function main() {
  const origin = 'http://127.0.0.1:43111';
  const start = '/journeys/search';
  const results = start + '/results';
  const next = start + '/page/2';
  const detail = '/journeys/apps/202';
  const login = '/journeys/login';
  const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
  const {query, targetTitle, maxPages, testSession} = params;
  const fields = ['query', 'targetTitle', 'maxPages', 'testSession'];
  const validText = value => typeof value === 'string' && value.length <= 60 && value.trim().length > 0 &&
    !/[\u0000-\u001f\u007f]/.test(value);
  if (Object.keys(params).length !== fields.length || !fields.every(key => Object.hasOwn(params, key)) ||
      !validText(query) || !validText(targetTitle) || ![1, 2].includes(maxPages) ||
      typeof testSession !== 'string' || !uuid.test(testSession)) {
    throw Error('Invalid search journey parameters');
  }

  const keyword = query.trim();
  const title = targetTitle.trim();
  const deadline = performance.now() + 30000;
  const documents = [];
  const pages = [];
  let phase = 'start';
  let pendingClick = false;
  const outcome = (status, extra = {}) => ({status, testSession, pagesChecked:pages.length, pages, documents, ...extra});
  const remaining = () => {
    const ms = Math.min(10000, Math.floor(deadline - performance.now()));
    if (ms < 1) throw Object.assign(new Error('Search journey timed out'), {code:'E_TIMEOUT'});
    return ms;
  };
  // Immediate Locator reads have no timeout parameter. A timed-out read cannot advance to an action.
  async function read(operation) {
    const timeout = remaining();
    let timer;
    try {
      return await Promise.race([operation(), new Promise((_, reject) => {
        timer = setTimeout(() => reject(Object.assign(new Error('Search journey read timed out'), {code:'E_TIMEOUT'})), timeout);
      })]);
    } finally {
      clearTimeout(timer);
    }
  }
  const attr = (locator, name) => read(() => locator.getAttribute(name));
  const navClick = async locator => {
    const timeout = remaining();
    pendingClick = true;
    await locator.click({waitUntil:'domcontentloaded', timeout});
    pendingClick = false;
  };
  const sessionQuery = prior => prior === undefined ? {s:testSession} : {s:testSession, from:prior};
  function matches(url, path, queryFields) {
    const entries = Object.entries(queryFields);
    return url.origin === origin && url.pathname === path && !url.username && !url.password && !url.hash &&
      [...url.searchParams].length === entries.length && entries.every(([key, value]) => url.searchParams.get(key) === value);
  }
  async function documentAt(url, kind, pageNumber = '') {
    const marker = page.locator('#journey-document');
    const instance = await attr(marker, 'data-document-instance');
    if (!instance || !uuid.test(instance) || documents.some(doc => doc.documentInstance === instance) ||
        await attr(marker, 'data-session') !== testSession || await attr(marker, 'data-kind') !== kind ||
        await attr(marker, 'data-page') !== String(pageNumber)) throw Error('Search journey document identity mismatch');
    documents.push({kind, url:url.href, documentInstance:instance});
    return instance;
  }
  async function linkMatches(link, url, path, queryFields) {
    const href = await attr(link, 'href');
    return href && matches(new URL(href, url), path, queryFields) && await attr(link, 'target') === null;
  }
  const currentUrl = async () => new URL(await read(() => page.url()));

  try {
    const initial = await currentUrl();
    if (!matches(initial, start, sessionQuery())) return outcome('unexpected-target', {phase});
    let prior = await documentAt(initial, 'start');
    const form = page.locator('#journey-search-form');
    if (await attr(form, 'action') !== results || await attr(form, 'method') !== 'get' ||
        await attr(form, 'target') !== null || await attr(form.locator('input[name="s"]'), 'value') !== testSession ||
        await attr(form.locator('input[name="from"]'), 'value') !== prior) throw Error('Search form destination mismatch');
    const input = form.getByLabel('搜索关键词', {exact:true});
    const submit = form.getByRole('button', {name:'搜索', exact:true});
    for (const override of ['form', 'formaction', 'formmethod', 'formtarget']) {
      if (await attr(submit, override) !== null) throw Error('Search submit destination override');
    }
    phase = 'fill';
    await input.fill(keyword, {timeout:remaining()});
    if (await read(() => input.inputValue()) !== keyword) throw Error('Search input readback mismatch');
    phase = 'search';
    await navClick(submit);

    for (let number = 1; number <= maxPages; number++) {
      phase = 'results-' + number;
      const url = await currentUrl();
      if (number === 2 && matches(url, login, sessionQuery(prior))) {
        await documentAt(url, 'login');
        return outcome('login-required', {recoveryUrl:url.href});
      }
      const expectedPath = number === 1 ? results : next;
      const expectedQuery = number === 1 ? {...sessionQuery(prior), q:keyword} : sessionQuery(prior);
      if (!matches(url, expectedPath, expectedQuery)) return outcome('unexpected-target', {phase});
      prior = await documentAt(url, 'page-' + number, number);
      const list = page.locator('#results');
      await list.waitFor({state:'visible', timeout:remaining()});
      const echoed = await read(() => page.locator('#search-query').textContent());
      if (echoed !== keyword) throw Error('Search query readback mismatch');

      const cards = list.locator('article[data-id]');
      const count = await read(() => cards.count());
      if (count > 2) throw Error('Search journey card budget exceeded');
      const cardIds = [];
      const hits = [];
      for (let index = 0; index < count; index++) {
        const card = cards.nth(index);
        const id = await attr(card, 'data-id');
        if (![String(number * 100 + 1), String(number * 100 + 2)].includes(id) || cardIds.includes(id)) {
          throw Error('Search journey card identity mismatch');
        }
        cardIds.push(id);
        const link = card.getByRole('link', {name:title, exact:true});
        const matchesInCard = await read(() => link.count());
        if (matchesInCard > 1) return outcome('ambiguous', {phase});
        if (matchesInCard === 1 && await read(() => link.isVisible()) && await read(() => link.textContent()) === title) {
          hits.push({id, link});
        }
      }
      pages.push({number, documentInstance:prior, cardIds});
      if (hits.length > 1) return outcome('ambiguous', {phase});
      if (hits.length === 1) {
        phase = 'detail';
        const {id, link} = hits[0];
        if (id !== '202' || !await linkMatches(link, url, detail, sessionQuery(prior))) {
          return outcome('unexpected-target', {phase});
        }
        await navClick(link);
        const landing = await currentUrl();
        if (!matches(landing, detail, sessionQuery(prior))) return outcome('unexpected-target', {phase});
        await documentAt(landing, 'detail');
        const heading = page.getByRole('heading', {name:title, exact:true});
        if (!await read(() => heading.isVisible()) || await read(() => page.locator('h1').textContent()) !== title ||
            !await read(() => page.locator('#record-id').isVisible()) ||
            await read(() => page.locator('#record-id').textContent()) !== '202') throw Error('Search detail verification failed');
        return outcome('found', {title, recordId:'202', detailUrl:landing.href});
      }
      if (number < maxPages) {
        phase = 'next';
        const link = page.getByRole('link', {name:'下一页', exact:true});
        if (!await linkMatches(link, url, next, sessionQuery(prior))) return outcome('unexpected-target', {phase});
        await navClick(link);
      }
    }
    return outcome('no-match');
  } catch (error) {
    if (error.code === 'E_TIMEOUT' || error.code === 'E_EFFECT_UNKNOWN') {
      return outcome(pendingClick || error.code === 'E_EFFECT_UNKNOWN' ? 'action-unconfirmed' : 'timeout', {phase});
    }
    // Preserve Authority, document replacement and other SDK errors on the original run.
    throw error;
  }
}
