import {randomUUID} from 'node:crypto';

const origin = 'http://127.0.0.1:43111';
const start = '/journeys/search';
const results = start + '/results';
const next = start + '/page/2';
const detail = '/journeys/apps/202';
const login = '/journeys/login';
const title = '云控发布指南';
const routes = new Set([start, results, next, detail, login]);
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const escapeHtml = value => value.replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c]);

// The Lab owner pre-registers fresh UUIDs. The ledger lasts for this Lab instance.
export function createSearchJourneyFixture(registrations = [], onEvent = () => {}) {
  if (!Array.isArray(registrations) || registrations.length > 32) throw Error('Invalid search fixture registrations');
  const sessions = new Map();
  for (const {id, scenario = 'normal'} of registrations) {
    if (typeof id !== 'string' || !uuid.test(id) || sessions.has(id) ||
        !['normal', 'login', 'ambiguous', 'external-link', 'missing-results'].includes(scenario)) {
      throw Error('Invalid search fixture session');
    }
    sessions.set(id, {scenario, stage:'registered', documentInstance:null, counts:{search:0, next:0, detail:0}, events:[]});
  }
  const reject = status => ({status, body:'Search fixture request rejected'});

  function handle(method, host, url) {
    const route = url.pathname;
    if (!routes.has(route)) return null;
    if (method !== 'GET' || host !== '127.0.0.1:43111' || url.origin !== origin) return reject(403);
    const sessionId = url.searchParams.get('s');
    const session = sessions.get(sessionId);
    if (!session) return reject(404);
    const prior = url.searchParams.get('from');
    const query = url.searchParams.get('q');
    const keys = route === start ? ['s'] : route === results ? ['s', 'from', 'q'] : ['s', 'from'];
    if ([...url.searchParams].length !== keys.length || !keys.every(key => url.searchParams.getAll(key).length === 1)) return reject(400);
    if (prior !== session.documentInstance) return reject(409);

    const record = (action, kind, documentInstance, cardIds = []) => {
      const event = {sequence:session.events.length + 1, sessionId, route, action, kind, documentInstance,
        fromDocumentInstance:prior, cardIds, counts:{...session.counts}};
      session.events.push(event);
      onEvent(structuredClone(event));
    };
    const destination = (pathname, from) => pathname + '?' + new URLSearchParams({s:sessionId, from});
    const render = (kind, content, action = 'serve', pageNumber = '') => {
      const instance = randomUUID();
      const {body, cardIds} = content(instance);
      session.stage = kind;
      session.documentInstance = instance;
      record(action, kind, instance, cardIds);
      return {status:200, body:'<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>OpenDesk 搜索 Lab</title>' +
        '<main id="journey-document" data-session="' + sessionId + '" data-document-instance="' + instance +
        '" data-kind="' + kind + '" data-page="' + pageNumber + '">' + body + '</main></html>'};
    };
    const resultContent = (number, instance) => {
      const cards = number === 1 ? [[101,'云控入门'], [102,title + '（旧版）']] : [[201,'云控权限说明'], [202,title]];
      const matched = cards.filter(([, label]) => label.includes(session.query));
      if (number === 2 && session.scenario === 'ambiguous' && matched.some(([id]) => id === 202)) {
        return renderCards(number, instance, [[201,title], [202,title]]);
      }
      return renderCards(number, instance, matched);
    };
    const renderCards = (number, instance, cards) => {
      const hasResults = number !== 2 || session.scenario !== 'missing-results';
      const rows = cards.map(([id, label]) => {
        const href = id === 202 && session.scenario === 'external-link' ? 'http://localhost:43111/journeys/apps/202' :
          destination('/journeys/apps/' + id, instance);
        return '<article data-id="' + id + '"><a href="' + escapeHtml(href) + '">' + escapeHtml(label) + '</a></article>';
      }).join('');
      const list = hasResults ? '<section id="results">' + (rows || '<p>本页没有搜索结果</p>') + '</section>' : '';
      const more = number === 1 ? '<a href="' + escapeHtml(destination(next, instance)) + '">下一页</a>' : '';
      return {body:'<h1>搜索结果</h1><p id="search-query">' + escapeHtml(session.query) + '</p>' + list + more,
        cardIds:hasResults ? cards.map(([id]) => id) : []};
    };

    if (route === start && session.stage === 'registered') {
      return render('start', instance => ({body:'<h1>搜索 Lab</h1><form id="journey-search-form" method="get" action="' + results + '">' +
        '<input type="hidden" name="s" value="' + sessionId + '"><input type="hidden" name="from" value="' + instance + '">' +
        '<label>搜索关键词<input type="search" name="q" maxlength="60" required></label><button type="submit">搜索</button></form>'}));
    }
    if (route === results && session.stage === 'start') {
      if (!query || query !== query.trim() || query.length > 60 || /[\u0000-\u001f\u007f]/.test(query)) return reject(400);
      session.query = query;
      session.counts.search++;
      return render('page-1', instance => resultContent(1, instance), 'search', 1);
    }
    if (route === next && session.stage === 'page-1') {
      session.counts.next++;
      if (session.scenario === 'login') {
        session.stage = 'login-pending';
        record('next', 'login-pending', null);
        return {status:303, location:destination(login, prior), body:''};
      }
      return render('page-2', instance => resultContent(2, instance), 'next', 2);
    }
    if (route === login && session.stage === 'login-pending') {
      return render('login', () => ({body:'<h1>测试会话登录已中断</h1><p>请由设备持有人恢复登录，再明确发起新会话。</p>'}));
    }
    if (route === detail && session.stage === 'page-2' && title.includes(session.query) && session.scenario === 'normal') {
      session.counts.detail++;
      return render('detail', () => ({body:'<h1>' + title + '</h1><p id="record-id">202</p>'}), 'detail');
    }
    return reject(409);
  }
  return {handle, snapshot: id => sessions.has(id) ? structuredClone(sessions.get(id).events) : null};
}
