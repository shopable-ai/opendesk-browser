import assert from 'node:assert/strict';
import test from 'node:test';
import {JSDOM} from 'jsdom';
import {createIyfIntroTracker, createIyfTimingCompatibility, createIyfReader, identifyIyfPlayer, isIyfOrdinaryPlaylist, nextIyfEpisode} from '../src/page/iyf-player.js';

const href = 'https://www.iyf.tv/play/seriesA?id=episode200';
const href201 = 'https://www.iyf.tv/play/seriesA?id=episode201';
const link = (id, number, active = '') => '<app-media-button><a class="media-button ' + active +
  '" href="/play/seriesA?id=' + id + '" title="' + number + '">' + number + '</a></app-media-button>';

test('the shared outro requires the verified edition, adjacent entries and matching segment source', async t => {
  const work = 'nzStNhOoTLR';
  const {window} = new JSDOM('<app-list><div class="n-media-list">' +
    (link('MpGdW0H9jwB', 446, 'active') + link('yCjdgrQGoVV', 447)).replaceAll('seriesA', work) +
    '</div></app-list>', {url: 'https://www.iyf.tv/play/' + work + '?id=MpGdW0H9jwB'});
  t.after(() => window.close());
  const cdn = 'https://example.pipecdn.vip/';
  let resources = [{name: cdn + 'a/edition.m3u8?signature=discard'}, {name: cdn + 'a/001.ts'}];
  const subtle = {async digest(algorithm, bytes) {
    assert.equal(algorithm, 'SHA-256');
    assert.equal(new TextDecoder().decode(bytes), '/a/edition.m3u8');
    return Buffer.from('3aa17db441dd5c89a471ffb4411fea9059d75cdfb800fd83a6141a8f58eb79ac', 'hex');
  }};
  const verify = createIyfTimingCompatibility({getEntriesByType: () => [...resources]}, subtle);
  const own = {work, order: 446, context: {title: '妖神记第4季', episodeKey: 'MpGdW0H9jwB'}, source: 'blob:media',
    media: {duration: 472.448, videoWidth: 864, videoHeight: 486}, list: window.document.querySelector('app-list')};
  assert.deepEqual(await verify(own), {outroGroup: 's4-446-447-v1', outroEpisodes: '446 / 447'});
  assert.deepEqual(await verify({...own, media: {...own.media, duration: 473}}), {});
  const neighbor = own.list.querySelector('a[title="447"]');
  neighbor.remove();
  assert.deepEqual(await verify(own), {});
  own.list.querySelector('.n-media-list app-media-button:last-child').append(neighbor);
  resources = [...resources, {name: cdn + 'b/002.ts'}];
  assert.deepEqual(await verify(own), {});
});

test('the 455 intro needs its own pinned source and the 454 playlist entry', async t => {
  const work = 'nzStNhOoTLR';
  const {window} = new JSDOM('<app-list><div class="n-media-list">' +
    (link('veL3PUmjEY9', 454) + link('nr7rRrzv0u4', 455, 'active') + link('8ZYkrVhdUA8', 456)).replaceAll('seriesA', work) +
    '</div></app-list>', {url: 'https://www.iyf.tv/play/' + work + '?id=nr7rRrzv0u4'});
  t.after(() => window.close());
  let path = 'a';
  const timing = {getEntriesByType: () => ['clip.m3u8', '001.ts'].map(file => ({name: 'https://cdn.pipecdn.vip/' + path + '/' + file}))};
  const subtle = {async digest(_, input) {
    return new TextDecoder().decode(input) === '/a/clip.m3u8'
      ? Buffer.from('d727b7aa1de57224c552f84864eed1429b7b8da811efb59312474f03a95c60f8', 'hex') : Buffer.alloc(32);
  }};
  const read = createIyfTimingCompatibility(timing, subtle);
  const own = {work, order: 455, context: {title: '妖神记第4季', episodeKey: 'nr7rRrzv0u4'}, source: 'blob:media',
    media: {duration: 472.704, videoWidth: 864, videoHeight: 486}, list: window.document.querySelector('app-list')};
  const both = {introGroup: 's4-454-455-v1', introEpisodes: '454 / 455 / 456',
    outroGroup: 's4-454-455-credits-v1', outroEpisodes: '454 / 455'};
  assert.deepEqual(await read(own), both);
  const episode456 = own.list.querySelector('a[title="456"]');
  episode456.href = '/play/' + work + '?id=unverified';
  assert.deepEqual(await read(own), {outroGroup: both.outroGroup, outroEpisodes: both.outroEpisodes});
  episode456.href = '/play/' + work + '?id=8ZYkrVhdUA8';
  const neighbor = own.list.querySelector('a[title="454"]');
  neighbor.href = '/play/' + work + '?id=alternate';
  assert.deepEqual(await read(own), {});
  neighbor.href = '/play/' + work + '?id=veL3PUmjEY9';
  path = 'another-edition';
  assert.deepEqual(await read(own), {});
});

test('the same playlist entries cannot authenticate a new iYF media generation with old resource evidence', async t => {
  const work = 'nzStNhOoTLR';
  const links = link('veL3PUmjEY9', 454) + link('nr7rRrzv0u4', 455) + link('8ZYkrVhdUA8', 456);
  const {window} = new JSDOM('<app-list><div class="n-media-list">' + links.replaceAll('seriesA', work) + '</div></app-list>', {url: href});
  t.after(() => window.close());
  let started = 50;
  const resources = {getEntriesByType: () => ['clip.m3u8', '001.ts'].map((name, i) => ({
    name: 'https://cdn.pipecdn.vip/a/' + name, startTime: started + i,
  }))};
  const deferred = Promise.withResolvers();
  const read = createIyfTimingCompatibility(resources, {digest: () => deferred.promise});
  const own = {work, order: 455, href, context: {title: '妖神记第4季', episodeKey: 'nr7rRrzv0u4'},
    source: 'blob:a', media: {duration: 472.704, videoWidth: 864, videoHeight: 486}, list: window.document.querySelector('app-list')};
  const old = read(own);
  read.invalidate(own.media);
  const next = {...own, source: 'blob:b'};
  assert.deepEqual(await read(next), {});
  deferred.resolve(Buffer.from('d727b7aa1de57224c552f84864eed1429b7b8da811efb59312474f03a95c60f8', 'hex'));
  assert.deepEqual(await old, {});
  started = 70;
  assert.equal((await read(next)).outroGroup, 's4-454-455-credits-v1');
  const corrected = read(next);
  own.media.duration = 500;
  assert.deepEqual(await corrected, {});
});

test('the verified 456 edition shares the saved 454–455 intro group', async t => {
  const work = 'nzStNhOoTLR';
  const episodeKey = '8ZYkrVhdUA8';
  const {window} = new JSDOM('<app-list><div class="n-media-list">' +
    (link('veL3PUmjEY9', 454) + link('nr7rRrzv0u4', 455) + link(episodeKey, 456, 'active'))
      .replaceAll('seriesA', work) + '</div></app-list>', {url: 'https://www.iyf.tv/play/' + work + '?id=' + episodeKey});
  t.after(() => window.close());
  let path = 'verified';
  const timing = {getEntriesByType: () => ['clip.m3u8', '001.ts'].map(file => ({name: 'https://cdn.pipecdn.vip/' + path + '/' + file}))};
  const subtle = {async digest(_, input) {
    return new TextDecoder().decode(input) === '/verified/clip.m3u8'
      ? Buffer.from('386dbfd1c47d3d4506f8d3a00b6321176d8aa386520ba2a8553a759f0ae019da', 'hex') : Buffer.alloc(32);
  }};
  const verify = createIyfTimingCompatibility(timing, subtle);
  const own = {work, order: 456, context: {title: '妖神记第4季', episodeKey}, source: 'blob:media',
    media: {duration: 472.704, videoWidth: 864, videoHeight: 486}, list: window.document.querySelector('app-list')};
  assert.deepEqual(await verify(own), {introGroup: 's4-454-455-v1', introEpisodes: '454 / 455 / 456'});
  path = 'another-edition';
  assert.deepEqual(await verify(own), {});
});

test('the verified 464 edition inherits both existing groups and requires its own playlist row', async t => {
  const work = 'nzStNhOoTLR';
  const episodeKey = 'NgqFZrU0W1A';
  const links = link('veL3PUmjEY9', 454) + link('nr7rRrzv0u4', 455) +
    link('8ZYkrVhdUA8', 456) + link(episodeKey, 464, 'active');
  const {window} = new JSDOM('<app-list><div class="n-media-list">' + links.replaceAll('seriesA', work) +
    '</div></app-list>', {url: 'https://www.iyf.tv/play/' + work + '?id=' + episodeKey});
  t.after(() => window.close());
  let path = 'verified';
  const timing = {getEntriesByType: () => ['clip.m3u8', '001.ts'].map(file => ({name: 'https://cdn.pipecdn.vip/' + path + '/' + file}))};
  const subtle = {async digest(_, input) {
    return new TextDecoder().decode(input) === '/verified/clip.m3u8'
      ? Buffer.from('7ac3d6050298d0cea17ba03bec764e9ae367db33ddb65eeebd01e14582fae7cf', 'hex') : Buffer.alloc(32);
  }};
  const verify = createIyfTimingCompatibility(timing, subtle);
  const own = {work, order: 464, context: {title: '妖神记第4季', episodeKey}, source: 'blob:media',
    media: {duration: 472.682688, videoWidth: 864, videoHeight: 486}, list: window.document.querySelector('app-list')};
  const outro = {outroGroup: 's4-454-455-credits-v1', outroEpisodes: '454 / 455 / 464'};
  assert.deepEqual(await verify(own), {...outro, introGroup: 's4-454-455-v1', introEpisodes: '454 / 455 / 456 / 464'});
  const row456 = own.list.querySelector('a[title="456"]');
  row456.href = '/play/' + work + '?id=unverified';
  assert.deepEqual(await verify(own), outro);
  const row464 = own.list.querySelector('a[title="464"]');
  row464.href = '/play/' + work + '?id=other-version';
  assert.deepEqual(await verify(own), {});
  row464.href = '/play/' + work + '?id=' + episodeKey;
  path = 'another-edition';
  assert.deepEqual(await verify(own), {});
});

function fixture(t) {
  const {window} = new JSDOM('<app-video-info><div class="video-detail"><div><h4 class="d-inline">作品</h4>' +
    '<h4 class="d-inline" id="episode">200</h4></div></div></app-video-info>' +
    '<aa-videoplayer><div><vg-player id="main-player"><vg-controls class="player-title-bar">' +
    '<div class="player-title"><span>作品</span><span id="player-episode">200</span></div></vg-controls>' +
    '<dn-dialog id="coin-or-upgrade-to-skip-ad"></dn-dialog><video id="video_player"></video></vg-player></div>' +
    '<vg-airplay><video></video></vg-airplay></aa-videoplayer><video id="unrelated"></video>' +
    '<div id="playPageBottom"><a class="media-button" href="/play/unrelated?id=other">201</a>' +
    '<div class="playlist-new"><app-list><div class="medias-selector-expandable-tabs-nav medias-selector-expandable-tabs-nav-hidden">' +
    '<button class="active playing">200-201</button></div><div class="medias-selector-expandable-tabs-nav">' +
    '<button class="active playing">200-201</button></div><div class="n-media-list">' +
    link('episode201', 201) + link('episode200', 200, 'active') + '</div></app-list></div></div>', {url: href});
  t.after(() => window.close());
  window.Element.prototype.getClientRects = () => [{}];
  const doc = window.document, media = doc.querySelector('#video_player');
  let source = 'opaque-current-source';
  Object.defineProperties(media, {
    currentSrc: {get: () => source}, readyState: {value: 4}, videoWidth: {value: 853},
    videoHeight: {value: 480}, duration: {value: 1156, writable: true},
  });
  return {doc, media, setSource: next => {source = next;}};
}

test('the exact iYF intro notice and first landing belong to the same media, source and episode', t => {
  const {doc, media, setSource} = fixture(t);
  const own = identifyIyfPlayer(doc, href);
  const tracker = createIyfIntroTracker(doc);
  tracker.observe(href);
  assert.equal(tracker.read(own), null);
  own.root.insertAdjacentHTML('afterbegin', '<div class="caption show"><span class="inner">已为您跳过片头</span></div>');
  tracker.observe(href);
  media.currentTime = 50;
  tracker.mediaEvent('seeking', media, href);
  assert.deepEqual(tracker.read(own), {target: 50, settled: false});
  assert.equal(tracker.read({...own, href: href201}), null);
  tracker.userInput({type: 'pointerdown', target: media});
  assert.equal(tracker.read(own), null);
  tracker.observe(href);
  assert.equal(tracker.read(own), null);
  setSource('different-source');
  tracker.observe(href);
  assert.equal(tracker.read(own), null);
});

test('iYF a late binding requires a fresh intro notice and a short first played span, and drops a competing seek', t => {
  const {doc, media} = fixture(t);
  const own = identifyIyfPlayer(doc, href);
  let clock = 0;
  Object.defineProperty(doc.defaultView.performance, 'now', {value: () => clock});
  const tracker = createIyfIntroTracker(doc);
  Object.defineProperty(media, 'played', {value: {length: 1, start: () => 50.205, end: () => 50.6}});
  media.currentTime = 50.6;
  tracker.observe(href);
  assert.equal(tracker.read(own), null);
  own.root.insertAdjacentHTML('afterbegin', '<div class="caption show"><span class="inner">已为您跳过片头</span></div>');
  tracker.observe(href);
  assert.deepEqual(tracker.read(own), {target: 50.205, settled: false});
  clock = 500;
  media.currentTime = 50.205;
  tracker.mediaEvent('seeking', media, href);
  clock = 1000;
  media.currentTime = 50.6;
  assert.deepEqual(tracker.read(own), {target: 50.205, settled: false});
  clock = 1300;
  assert.deepEqual(tracker.read(own), {target: 50.205, settled: true});
  media.currentTime = 82;
  tracker.mediaEvent('seeking', media, href);
  assert.equal(tracker.read(own), null);
});

test('iYF still recognizes its visible native intro notice when the module starts after four played seconds', t => {
  const {doc, media} = fixture(t);
  const own = identifyIyfPlayer(doc, href);
  let clock = 5000;
  Object.defineProperty(doc.defaultView.performance, 'now', {value: () => clock});
  Object.defineProperty(media, 'played', {value: {length: 1, start: () => 90, end: () => media.currentTime}});
  own.root.insertAdjacentHTML('afterbegin', '<div class="caption show"><span class="inner">已为您跳过片头</span></div>');
  const tracker = createIyfIntroTracker(doc);
  media.currentTime = 94.5;
  tracker.observe(href);
  assert.deepEqual(tracker.read(own), {target: 90, settled: false});
  clock += 750;
  media.currentTime = 95.25;
  assert.deepEqual(tracker.read(own), {target: 90, settled: true});
  media.currentTime = 96.1;
  assert.equal(tracker.read(own), null);
  const late = createIyfIntroTracker(doc);
  late.observe(href);
  assert.equal(late.read(own), null);
});

test('iYF resolves the bare work URL to its active first episode and shares the explicit URL rule identity', t => {
  const {doc, media} = fixture(t);
  const bare = 'https://www.iyf.tv/play/seriesA';
  const explicit = bare + '?id=episode1';
  const active = doc.querySelector('a.media-button.active');
  const other = doc.querySelector('a.media-button[title="201"]');
  active.href = explicit;
  active.title = active.textContent = '01';
  other.href = bare + '?id=episode2';
  other.title = other.textContent = '02';
  for (const heading of doc.querySelectorAll('#episode, #player-episode')) heading.textContent = '01';

  const own = identifyIyfPlayer(doc, bare);
  assert.equal(own.state, 'ready');
  assert.equal(own.media, media);
  assert.equal(own.href, bare);
  assert.equal(own.order, 1);
  assert.equal(own.context.episode, '01');
  assert.equal(own.context.episodeKey, 'episode1');
  assert.deepEqual(identifyIyfPlayer(doc, explicit).context, own.context);
  assert.equal(isIyfOrdinaryPlaylist(own), true);
  assert.equal(identifyIyfPlayer(doc, bare + '?id=').state, 'unavailable');
  assert.equal(identifyIyfPlayer(doc, bare + '?source=unknown').state, 'unavailable');
  assert.equal(identifyIyfPlayer(doc, other.href).state, 'unavailable');
  active.href = bare;
  assert.equal(identifyIyfPlayer(doc, bare).state, 'unavailable');
  active.href = 'https://www.iyf.tv/play/differentWork?id=episode1';
  assert.equal(identifyIyfPlayer(doc, bare).state, 'unavailable');
  active.classList.remove('active');
  other.classList.add('active');
  for (const heading of doc.querySelectorAll('#episode, #player-episode')) heading.textContent = '02';
  assert.equal(identifyIyfPlayer(doc, bare).state, 'unavailable');
  assert.equal(identifyIyfPlayer(doc, other.href).context.episodeKey, 'episode2');
});

test('iYF requires a matching route, episode labels and sole playable main video', t => {
  const {doc, media} = fixture(t);
  const own = identifyIyfPlayer(doc, href);
  assert.equal(own.state, 'ready');
  assert.equal(own.media, media);
  assert.equal(own.context.episodeKey, 'episode200');
  assert.equal(own.context.season, '季号未提供');
  assert.equal(own.context.line, '线路未标识');
  assert.equal(identifyIyfPlayer(doc, href201).state, 'unavailable');
  assert.equal(identifyIyfPlayer(doc, href + '&id=other').state, 'unavailable');
  assert.equal(identifyIyfPlayer(doc, href.replace('www.iyf.tv', 'www.iyf.tv.example.test')).state, 'unavailable');
  const dialog = doc.querySelector('#coin-or-upgrade-to-skip-ad');
  dialog.innerHTML = '<div>广告</div>';
  assert.equal(identifyIyfPlayer(doc, href).state, 'unavailable');
  dialog.firstElementChild.hidden = true;
  assert.equal(identifyIyfPlayer(doc, href).state, 'ready');
  const other = doc.createElement('video');
  Object.defineProperty(other, 'currentSrc', {value: 'other-source'});
  own.root.append(other);
  assert.equal(identifyIyfPlayer(doc, href).state, 'unavailable');
  other.remove();
  doc.querySelector('#player-episode').textContent = '201';
  assert.equal(identifyIyfPlayer(doc, href).state, 'unavailable');
});

test('iYF waits for new episode identity if the next source loads before the route catches up', t => {
  const {doc, media, setSource} = fixture(t);
  const read = createIyfReader(doc);
  assert.equal(read(href).state, 'ready');
  media.currentTime = 305;
  media.duration = 1150;
  setSource('user-selected-definition');
  assert.equal(read(href).media.duration, 1150);
  media.currentTime = 1145;
  assert.equal(read(href).state, 'ready');
  media.currentTime = 0;
  setSource('next-episode-source');
  assert.equal(read(href).state, 'unavailable');
  doc.querySelector('#player-episode').textContent = '201';
  doc.querySelector('#episode').textContent = '201';
  doc.querySelector('a[title="200"]').classList.remove('active');
  doc.querySelector('a[title="201"]').classList.add('active');
  assert.equal(read(href201).context.episode, '201');
});

test('iYF does not bind a short replacement in the main video slot while the feature title is gone', t => {
  const {doc, media, setSource} = fixture(t);
  const read = createIyfReader(doc);
  media.currentTime = 1147;
  assert.equal(read(href).state, 'ready');
  doc.querySelector('.player-title-bar').remove();
  setSource('site-interstitial');
  media.currentTime = 0;
  media.duration = 19.767;
  assert.equal(read(href).state, 'unavailable');
});

test('iYF keeps only the verified current media when the floating layout removes the title', t => {
  const {doc, media, setSource} = fixture(t);
  const read = createIyfReader(doc);
  const {root} = read(href);
  const titleBar = root.querySelector('.player-title-bar');
  titleBar.remove();
  root.insertAdjacentHTML('afterbegin', '<div class="floating-player-controls"><button class="close-small-player-button"></button></div>');
  assert.equal(createIyfReader(doc)(href).state, 'unavailable', 'A floating player cannot establish a new identity');
  assert.equal(read(href).media, media, 'Moving the same video must preserve its binding');
  doc.querySelector('#episode').textContent = '201';
  assert.equal(read(href).state, 'unavailable', 'Conflicting episode labels must stop playback automation');
  doc.querySelector('#episode').textContent = '200';
  assert.equal(read(href).state, 'unavailable', 'A lost identity must be verified again');
  root.prepend(titleBar);
  assert.equal(read(href).media, media);
  titleBar.remove();
  setSource('site-interstitial');
  assert.equal(read(href).state, 'unavailable', 'A different source cannot inherit the verified identity');
  root.prepend(titleBar);
  assert.equal(read(href).media, media);
  titleBar.remove();
  assert.equal(read(href).media, media);
  read.invalidate(media);
  assert.equal(read(href).state, 'unavailable', 'A trusted reload must reverify identity even if currentSrc is reused');
});

function floatingReload(t) {
  const {doc, media, setSource} = fixture(t);
  doc.title = '作品-200-免费在线观看-爱壹帆';
  const entry = {url: href, key: 'reload-entry'};
  const navigation = {activation: {navigationType: 'reload', entry}, currentEntry: {...entry}};
  Object.defineProperty(doc.defaultView, 'navigation', {value: navigation});
  const root = doc.querySelector('#main-player');
  root.querySelector('.player-title-bar').remove();
  root.insertAdjacentHTML('afterbegin', '<div class="floating-player-controls"><vg-play-pause></vg-play-pause>' +
    '<div class="close-small-player-button"></div></div>');
  return {doc, root, media, setSource, navigation};
}

test('an iYF floating reload connects only after its first main video settles at the native intro landing', t => {
  const {doc, root, media} = floatingReload(t);
  let clock = 0;
  Object.defineProperty(doc.defaultView.performance, 'now', {value: () => clock});
  const tracker = createIyfIntroTracker(doc);
  const read = createIyfReader(doc, tracker.read);
  assert.equal(read(href).state, 'unavailable');
  root.insertAdjacentHTML('afterbegin', '<div class="caption show"><span class="inner">已为您跳过片头</span></div>');
  tracker.observe(href);
  media.currentTime = 90;
  tracker.mediaEvent('seeking', media, href);
  assert.equal(read(href).state, 'unavailable');
  Object.defineProperty(media, 'played', {value: {length: 1, start: () => 90, end: () => 90.9}});
  media.currentTime = 90.9;
  clock = 900;
  doc.title = '作品-201-免费在线观看-爱壹帆';
  assert.equal(read(href).state, 'unavailable');
  doc.title = '作品-200-免费在线观看-爱壹帆';
  assert.equal(read(href).media, media);
  clock = 18000;
  assert.equal(read(href).media, media, 'An established media remains linked as it plays in the floating layout');
});

test('a titleless iYF reload cannot reuse startup evidence after a new source, history entry or load', t => {
  const {doc, media, setSource, navigation} = floatingReload(t);
  let settled = false;
  const intro = () => ({settled});
  const readers = Array.from({length: 3}, () => createIyfReader(doc, intro));
  for (const read of readers) assert.equal(read(href).state, 'unavailable');
  settled = true;
  readers[0].invalidate(media);
  assert.equal(readers[0](href).state, 'unavailable');
  navigation.currentEntry = {url: href, key: 'another-entry'};
  assert.equal(readers[1](href).state, 'unavailable');
  navigation.currentEntry = navigation.activation.entry;
  setSource('replacement');
  assert.equal(readers[2](href).state, 'unavailable');
});

test('iYF does not dispatch against site auto-next, partial groups or conflicting episode links', t => {
  const {doc} = fixture(t);
  const own = identifyIyfPlayer(doc, href);
  assert.deepEqual(nextIyfEpisode(own), {reason: 'next-site-handling'});
  doc.querySelector('.n-media-list').insertAdjacentHTML('beforeend', link('episode201', 201));
  assert.deepEqual(nextIyfEpisode(own), {reason: 'next-site-handling'});
  doc.querySelector('.n-media-list').insertAdjacentHTML('beforeend', link('other201', 201));
  assert.deepEqual(nextIyfEpisode(own), {reason: 'next-not-confirmed'});
  for (const a of own.list.querySelectorAll('a[title="201"]')) a.parentElement.remove();
  assert.deepEqual(nextIyfEpisode(own), {reason: 'next-list-gap'});
  own.list.querySelector('.medias-selector-expandable-tabs-nav:not(.medias-selector-expandable-tabs-nav-hidden) button')
    .textContent = '150-200';
  assert.deepEqual(nextIyfEpisode(own), {reason: 'next-list-incomplete'});
});

test('iYF validates ordinary playlist membership from the bound work and numeric episode links', t => {
  const work = 'nzStNhOoTLR';
  const episodes = [['TQ4YonqBJQ0', 468], ['UhTxxjN18sD', 469], ['Ou17Na17V0F', 470]];
  const {window} = new JSDOM('<app-list><div class="n-media-list">' +
    episodes.map(([id, number]) => link(id, number)).join('').replaceAll('seriesA', work) +
    '</div></app-list>', {url: 'https://www.iyf.tv/play/' + work + '?id=' + episodes[0][0]});
  t.after(() => window.close());
  const list = window.document.querySelector('app-list');
  const membership = (episodeKey, order) => isIyfOrdinaryPlaylist({work, list, order, context: {episodeKey}});
  for (const [id, number] of episodes) assert.equal(membership(id, number), true);
  assert.equal(membership('preview', 471), false);
  const link470 = list.querySelector('a[title="470"]');
  link470.setAttribute('href', '/play/otherWork?id=' + episodes[2][0]);
  assert.equal(membership(episodes[1][0], 469), false);
  link470.setAttribute('href', '/play/' + work + '?id=' + episodes[2][0]);
  link470.setAttribute('title', '469');
  link470.textContent = '469';
  assert.equal(membership(episodes[1][0], 469), false);
});
