const playerSelector = 'aa-videoplayer vg-player#main-player';
export const iyfMediaSelector = playerSelector + ' > video#video_player';
const listSelector = '#playPageBottom .playlist-new app-list';
const token = /^[a-zA-Z0-9_-]{1,48}$/;
const episodeNumber = /^(?:0?[1-9]|[1-9][0-9]{1,5})$/;
const text = el => el?.textContent.trim();
const only = (root, selector) => {
  const matches = root.querySelectorAll(selector);
  return matches.length === 1 ? matches[0] : null;
};
const visible = el => !el.closest('[hidden], [inert], [aria-hidden="true"]') && el.getClientRects().length > 0 &&
  (typeof el.checkVisibility !== 'function' || el.checkVisibility({visibilityProperty: true, opacityProperty: true}));

const iyfOrigin = 'https://www.iyf.tv';
export const isIyfSite = href => URL.parse(href)?.origin === iyfOrigin;

export function isIyfPage(href) {
  const url = URL.parse(href);
  return url?.origin === iyfOrigin && url.pathname.startsWith('/play/');
}

function route(href) {
  if (!isIyfPage(href)) return null;
  const url = new URL(href);
  const work = url.pathname.slice('/play/'.length), id = url.searchParams.get('id');
  if (url.username || url.password || url.hash || !token.test(work) ||
      (url.search && (!id || !token.test(id) || [...url.searchParams].length !== 1))) return null;
  return {work, id, href: url.href};
}

function entry(link) {
  const target = route(link.href);
  const label = link.getAttribute('title')?.trim();
  if (!target?.id || !episodeNumber.test(label ?? '') || text(link) !== label ||
      link.hasAttribute('download') || (link.target && link.target.toLowerCase() !== '_self') ||
      link.getAttribute('aria-disabled') === 'true') return null;
  return {...target, order: Number(label), link};
}

const entries = '.n-media-list app-media-button a.media-button';
const unavailable = reason => ({state: 'unavailable', reason});

// The season 4 credits were compared at matching offsets on these two iYF
// editions. The manifest path digest excludes CDN names and signed queries.
// A new cut requires fresh verification, even if iYF retains the episode URL.
const verifiedWork = 'nzStNhOoTLR';
const verifiedOutroEpisodes = {
  MpGdW0H9jwB: {order: 446, duration: 472.448, digest: '3aa17db441dd5c89a471ffb4411fea9059d75cdfb800fd83a6141a8f58eb79ac'},
  yCjdgrQGoVV: {order: 447, duration: 472.704, digest: '27ff02b04aaaf7e8b85aa3a76f3e4eefe0c9d62d6ab4f583a6e20d0d15974810'},
};
// Each edition shows the shared title at 01:48 and its own episode card
// at 01:58. Keep the intro group ID stable as verified editions are added.
const verifiedIntroEpisodes = {
  veL3PUmjEY9: {order: 454, duration: 472.704, digest: '0d74229e89bda5e9f1460dd405d65ab8cd03fd74a76c843cb4fc82d6f90ca2a0'},
  nr7rRrzv0u4: {order: 455, duration: 472.704, digest: 'd727b7aa1de57224c552f84864eed1429b7b8da811efb59312474f03a95c60f8'},
  '8ZYkrVhdUA8': {order: 456, duration: 472.704, digest: '386dbfd1c47d3d4506f8d3a00b6321176d8aa386520ba2a8553a759f0ae019da'},
};
// Episode 464 matches the title and episode-card timing independently of
// the credits, which were compared at End − 30 s, −18 s and −1.2 s.
const verified464 = {
  NgqFZrU0W1A: {order: 464, duration: 472.704, digest: '7ac3d6050298d0cea17ba03bec764e9ae367db33ddb65eeebd01e14582fae7cf'},
};
const verifiedTimings = [
  {group: 'outroGroup', label: 'outroEpisodes', id: 's4-446-447-v1', episodes: verifiedOutroEpisodes},
  // The original editions are already in the same credits at End − 32 s and remain
  // there at End − 1.2 s. End − 88 s is still episode-specific story content.
  {group: 'outroGroup', label: 'outroEpisodes', id: 's4-454-455-credits-v1', episodes: {
    veL3PUmjEY9: verifiedIntroEpisodes.veL3PUmjEY9,
    nr7rRrzv0u4: verifiedIntroEpisodes.nr7rRrzv0u4,
  }, additionalEpisodes: verified464},
  {group: 'introGroup', label: 'introEpisodes', id: 's4-454-455-v1', episodes: verifiedIntroEpisodes,
    additionalEpisodes: verified464},
].map(group => ({...group, editions: {...group.episodes, ...group.additionalEpisodes}}));

function currentIyfManifest(timing) {
  let manifest, segment;
  for (const resource of timing.getEntriesByType('resource').reverse()) {
    if (!/\.(?:m3u8|ts)(?:[?#]|$)/.test(resource.name)) continue;
    const url = new URL(resource.name);
    if (url.protocol !== 'https:' || !url.hostname.endsWith('.pipecdn.vip')) continue;
    if (!manifest && url.pathname.endsWith('.m3u8')) manifest = {path: url.pathname, started: resource.startTime};
    if (!segment && url.pathname.endsWith('.ts')) segment = {path: url.pathname, started: resource.startTime};
    if (manifest && segment) break;
  }
  const directory = path => path.slice(0, path.lastIndexOf('/') + 1);
  return manifest && segment && directory(manifest.path) === directory(segment.path) &&
    !(segment.started < manifest.started)
    ? manifest : undefined;
}

export function createIyfTimingCompatibility(timing, subtle) {
  let lastPath, lastDigest, generation;
  const sameSource = own => generation?.media === own.media && generation.source === own.source &&
    generation.href === own.href && !generation.retired;
  const read = async own => {
    if (!sameSource(own)) {
      generation = {media: own.media, source: own.source, href: own.href,
        previous: generation?.seen ?? generation?.previous, retired: false};
    }
    const reading = generation;
    if (own.work !== verifiedWork || own.context.title !== '妖神记第4季' || !own.source.startsWith('blob:')) return {};
    const {media} = own;
    if (media.videoWidth !== 864 || media.videoHeight !== 486) return {};
    const key = own.context.episodeKey;
    const groups = verifiedTimings.filter(({editions}) => Object.hasOwn(editions, key) && own.order === editions[key].order);
    if (!groups.length) return {};
    try {
      const observed = currentIyfManifest(timing);
      if (!observed || !subtle) return {};
      const {path, started} = observed;
      const previous = reading.previous;
      if (previous && !(Number.isFinite(started) && Number.isFinite(previous.started)
        ? started > previous.started : path !== previous.path)) return {};
      reading.seen = observed;
      if (path !== lastPath) {
        lastDigest = subtle.digest('SHA-256', new TextEncoder().encode(path)).then(bytes =>
          Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join(''));
        lastPath = path;
      }
      const digest = await lastDigest;
      const latest = currentIyfManifest(timing);
      if (reading !== generation || reading.retired || latest?.path !== path || latest?.started !== started ||
          media.videoWidth !== 864 || media.videoHeight !== 486) return {};
      const links = [...own.list.querySelectorAll(entries)];
      const hasEntry = ([id, {order}]) => {
        const candidates = links.filter(link => link.getAttribute('title')?.trim() === String(order));
        const row = candidates.length === 1 && entry(candidates[0]);
        return row && row.work === own.work && row.id === id && row.order === order;
      };
      const compatible = {};
      for (const group of groups) {
        const edition = group.editions[key];
        if (digest !== edition.digest || !(Math.abs(media.duration - edition.duration) < 0.05)) continue;
        const members = Object.entries(group.episodes);
        if (!members.every(hasEntry)) continue;
        const additional = Object.entries(group.additionalEpisodes ?? {}).filter(hasEntry);
        // Adding a verified cut must not require its row on older playlist pages.
        if (!Object.hasOwn(group.episodes, key) && !additional.some(([id]) => id === key)) continue;
        compatible[group.group] = group.id;
        compatible[group.label] = [...members, ...additional].map(([, {order}]) => order).join(' / ');
      }
      return compatible;
    } catch { return {}; }
  };
  read.invalidate = media => {
    if (generation?.media === media) generation.retired = true;
  };
  return read;
}

// iYF's HLS player can move a cold seek from just before a segment to
// just inside it. A nearby position alone does not establish that correction.
export function isIyfBufferNudge(media, target, position) {
  if (!(position > target && position - target <= 0.25)) return false;
  try {
    const ranges = media.buffered;
    let atSegmentStart = false;
    for (let i = 0; i < ranges.length; i++) {
      const start = ranges.start(i), end = ranges.end(i);
      if (start <= target && target < end) return false;
      if (target < start && start <= position && position < end && position - start <= 0.1) atSegmentStart = true;
    }
    return atSegmentStart;
  } catch { return false; }
}

export function createIyfIntroTracker(doc) {
  const now = () => doc.defaultView.performance.now();
  const maxArrivalProgress = 6;
  let arrival;

  function observe(href) {
    const root = only(doc, playerSelector);
    const media = root && only(root, ':scope > video#video_player');
    const source = media?.currentSrc;
    if (!source || !route(href)) { arrival = null; return; }
    if (arrival?.media !== media || arrival.root !== root || arrival.source !== source || arrival.href !== href) {
      arrival = {root, media, source, href};
    }
    if (arrival.cancelled || arrival.noticeTime !== undefined) return;
    const notice = only(root, ':scope > .caption.show > .inner');
    if (text(notice) !== '已为您跳过片头' || !visible(notice)) return;
    const {currentTime: time, played} = media;
    if (time < 0.75 && !played.length) {
      arrival.noticeTime = arrival.lastSeek = now();
    } else if (!media.seeking && played.length === 1 && played.start(0) >= 0.75 &&
        time - played.start(0) <= maxArrivalProgress && Math.abs(time - played.end(0)) <= 0.25) {
      // document_idle may bind after iYF has landed. The still-visible notice
      // and the first played span corroborate that arrival within the same
      // playback window used for dispatch.
      arrival.noticeTime = arrival.lastSeek = now();
      arrival.target = played.start(0);
    }
  }

  function mediaEvent(type, media, href) {
    if (type === 'seeking') observe(href);
    if (arrival?.media !== media) return;
    if (type === 'loadstart' || type === 'emptied') { arrival = null; return; }
    if (type !== 'seeking') {
      if (type !== 'pause' || media.paused) arrival.cancelled = true;
      return;
    }
    if (arrival.noticeTime === undefined || arrival.cancelled) return;
    const time = media.currentTime;
    if (arrival.target === undefined && time >= 0.75 && !media.played.length) {
      arrival.target = time;
    } else if (arrival.target === undefined || (Math.abs(time - arrival.target) > 0.01 &&
        !isIyfBufferNudge(media, arrival.target, time))) {
      arrival.cancelled = true;
    }
    arrival.lastSeek = now();
  }

  return {
    observe,
    mediaEvent,
    userInput(event) {
      if (arrival && (event.type === 'keydown' || arrival.root.contains(event.target))) arrival.cancelled = true;
    },
    read(own) {
      if (!arrival || arrival.cancelled || arrival.noticeTime === undefined || now() - arrival.noticeTime > 10000 ||
          own.root !== arrival.root || own.media !== arrival.media || own.source !== arrival.source || own.href !== arrival.href) return null;
      const {target, lastSeek} = arrival;
      const {currentTime: time, played} = own.media;
      if (target === undefined) return {settled: false};
      if (time < target - 0.25 || time - target > maxArrivalProgress) return null;
      // iYF can repeat the native seek just after the first playing event.
      // Wait for quiet time and actual playback before issuing our one seek.
      const settled = now() - lastSeek >= 750 && played.length === 1 &&
        Math.abs(played.start(0) - target) <= 0.25 &&
        played.end(0) - played.start(0) >= 0.25 && Math.abs(time - played.end(0)) <= 0.25;
      return {target, settled};
    },
  };
}

export function identifyIyfPlayer(doc, href, previous, verifyFloatingStartup) {
  const current = route(href);
  const info = only(doc, 'app-video-info .video-detail');
  const list = only(doc, listSelector);
  const root = only(doc, playerSelector);
  if (!current || !info || !list || !root) return unavailable('无法唯一确认 iYF 的作品、选集和播放器。');
  const heading = info.querySelectorAll(':scope > div > h4.d-inline');
  const playerHeading = root.querySelectorAll(':scope > .player-title-bar .player-title > span');
  const title = text(heading[0]), number = text(heading[1]);
  const activeLink = only(list, entries + '.active');
  const active = activeLink && entry(activeLink);
  // iYF can open episode 1 at the bare work URL. Use its explicit playlist
  // ID for rules, while keeping the actual URL for document and media checks.
  if (heading.length !== 2 || !title || title.length > 100 ||
      /[\u0000-\u001f\u007f]/.test(title) || !episodeNumber.test(number ?? '') ||
      active?.work !== current.work || active.order !== Number(number) ||
      (current.id ? active.href !== current.href : active.order !== 1)) {
    return unavailable('iYF 的网页、选集和播放器剧集尚未一致。');
  }

  const media = only(doc, iyfMediaSelector);
  const hasMatchingTitle = playerHeading.length === 2 &&
    title === text(playerHeading[0]) && number === text(playerHeading[1]);
  // The floating layout removes the title bar without reloading the video.
  const floating = !root.querySelector(':scope > .player-title-bar') &&
    only(root, ':scope > .floating-player-controls .close-small-player-button');
  const sameFloatingVideo = previous && floating &&
    previous.root === root && previous.media === media && previous.source === media?.currentSrc &&
    previous.href === current.href && previous.context.title === title && previous.context.episode === number;
  if (!media || media.error || !visible(media) || !media.currentSrc || media.readyState < 1 ||
      media.videoWidth <= 0 || media.videoHeight <= 0 || root.querySelector('iframe') ||
      [...root.querySelectorAll('video')].some(video => video !== media &&
        (video.currentSrc || !video.paused)) ||
      [...root.querySelectorAll('#coin-or-upgrade-to-skip-ad > *, #player-message-dialog > *')].some(visible)) {
    return unavailable('iYF 正片正在加载，或播放器当前无法唯一确认。');
  }
  const own = {state: 'ready', site: 'iyf', root, media, source: media.currentSrc, href: current.href,
    list, work: current.work, order: active.order, context: {
      seriesKey: 'iyf:' + current.work, episodeKey: active.id, title, episode: number,
      season: '季号未提供', line: '线路未标识',
    }};
  if (!hasMatchingTitle && !sameFloatingVideo && !(floating && verifyFloatingStartup?.(own))) {
    return unavailable('iYF 的网页、选集和播放器剧集尚未一致。');
  }
  return own;
}

// iYF can load the next source before it updates the URL and episode labels.
// A new media identity near the end cannot inherit the old episode's rules.
export function createIyfReader(doc, readNativeIntro) {
  let last, continuous = false;
  const {navigation, performance} = doc.defaultView;
  const activation = navigation?.activation;
  let startup = activation?.navigationType === 'reload' ? {entry: activation.entry} : null;

  function watchStartup(href) {
    if (!startup) return;
    // iYF can replace the history entry with the same URL on startup. A push
    // to another entry or route ends the initial document's eligibility.
    if (last || startup.entry?.url !== href || startup.entry.key !== navigation.currentEntry?.key ||
        performance.now() > 15000) { startup = null; return; }
    const root = only(doc, playerSelector);
    const media = root && only(root, ':scope > video#video_player');
    if (startup.media && (startup.root !== root || startup.media !== media || startup.source !== media.currentSrc)) {
      startup = null;
    } else if (media?.currentSrc && media.readyState >= 1) {
      Object.assign(startup, {root, media, source: media.currentSrc});
    }
  }

  function verifyFloatingStartup(own) {
    // A matching page label alone cannot identify a titleless blob. Accept
    // the first main source of a reload only with its own native intro landing.
    const {title, episode} = own.context;
    return startup?.media === own.media && doc.title === title + '-' + episode + '-免费在线观看-爱壹帆' &&
      readNativeIntro?.(own)?.settled === true;
  }

  const read = href => {
    watchStartup(href);
    const own = identifyIyfPlayer(doc, href, continuous ? last : null, verifyFloatingStartup);
    continuous = false;
    if (own.state !== 'ready') return own;
    const {media} = own;
    if (last?.href === own.href && (last.media !== media || last.source !== own.source) && last.nearEnd) {
      return unavailable('iYF 正在切换播放内容，等待剧集身份确认。');
    }
    const nearEnd = media.ended || (Number.isFinite(media.duration) && media.duration > 0 &&
      media.duration - media.currentTime <= 10);
    last = {...own, nearEnd};
    continuous = true;
    return own;
  };
  read.invalidate = media => {
    if (last?.media === media) continuous = false;
    if (startup?.media === media) startup = null;
  };
  return read;
}

export function nextIyfEpisode(own) {
  // The rendered range is a pagination group; it is not a season or a line.
  const group = only(own.list, '.medias-selector-expandable-tabs-nav:not(.medias-selector-expandable-tabs-nav-hidden) > button.active.playing');
  const range = /^([0-9]{1,6})\s*[-–]\s*([0-9]{1,6})$/.exec(text(group) ?? '');
  if (!range || !visible(group) || own.order < +range[1] || own.order > +range[2]) return {reason: 'next-list-incomplete'};
  const next = own.order + 1;
  if (next > +range[2]) return {reason: 'next-list-incomplete'};
  const byOrder = new Map(), byId = new Map();
  for (const link of own.list.querySelectorAll(entries)) {
    const row = entry(link);
    if (!row || row.work !== own.work || row.order < +range[1] || row.order > +range[2] ||
        (byOrder.has(row.order) && byOrder.get(row.order) !== row.id) ||
        (byId.has(row.id) && byId.get(row.id) !== row.order)) return {reason: 'next-not-confirmed'};
    byOrder.set(row.order, row.id);
    byId.set(row.id, row.order);
  }
  if (byOrder.get(own.order) !== own.context.episodeKey) return {reason: 'next-not-confirmed'};
  if (!byOrder.has(next)) return {reason: 'next-list-gap'};
  // The real site has independently switched episodes even before its active
  // link updated. There is no verified opt-out, same-line identity, or app receipt.
  return {reason: 'next-site-handling'};
}

export function isIyfOrdinaryPlaylist(own) {
  // The work route is the playlist identity. Numbered pagination tabs may
  // change between episodes, so validate membership in the current list.
  const numbered = [...own.list.querySelectorAll(entries)].filter(link =>
    episodeNumber.test(link.getAttribute('title')?.trim() ?? ''));
  const byOrder = new Map(), ids = new Set();
  for (const link of numbered) {
    const row = entry(link);
    if (!row || row.work !== own.work || byOrder.has(row.order) || ids.has(row.id)) return false;
    byOrder.set(row.order, row.id);
    ids.add(row.id);
  }
  return byOrder.size > 1 && byOrder.get(own.order) === own.context.episodeKey;
}
