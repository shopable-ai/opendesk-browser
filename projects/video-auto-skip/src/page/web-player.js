// Compact, synchronous lookup keys, not authorization. A live binding always checks
// the exact URL, currentSrc and element again. Do not send URLs to the sidebar.
function fingerprint(value) {
  let a = 0x811c9dc5, b = 0x9e3779b9;
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    a = Math.imul(a ^ code, 0x01000193);
    b = Math.imul(b ^ code, 0x85ebca6b);
    b ^= b >>> 13;
  }
  return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
}

// A link identifies the destination document, never the media it will load.
// Only use this key for the navigation receipt once a unique player is ready.
export const webDestination = href => ({seriesKey: 'web:' + fingerprint(href), episodeKey: 'page', line: 'web'});
const unavailable = reason => ({state: 'unavailable', reason});
const ad = /(?:^|[^a-z])(?:ads?|advert|advertisement|adslot|preroll|midroll|sponsored)(?:[^a-z]|$)|广告|廣告/i;

function candidate(media) {
  if (!(media instanceof media.ownerDocument.defaultView.HTMLVideoElement) ||
      media.closest('[hidden],[inert],[aria-hidden="true" i],[data-ad],[data-ad-slot]') ||
      media.checkVisibility?.({visibilityProperty: true, opacityProperty: true}) === false ||
      (media.loop && media.muted && media.autoplay && !media.controls)) return;
  for (let el = media; el; el = el.parentElement) {
    if (ad.test([el.id, el.className, el.getAttribute('aria-label')].join(' '))) return;
  }
  const {width, height} = media.getBoundingClientRect();
  if (width > 0 && height > 0) return {media, area: width * height};
}

export function identifyWebPlayer(doc, href, previous) {
  const videos = doc.getElementsByTagName('video');
  if (!videos.length) return unavailable('web-no-video');
  const url = URL.parse(href);
  if (!url || !/^https?:$/.test(url.protocol) || url.username || url.password) return unavailable('web-no-video');
  // Pick the visual target first. A second, smaller video must not take over
  // while the main one is loading, changing sources, or showing a live stream.
  const visible = Array.from(videos, candidate).filter(Boolean).sort((a, b) => b.area - a.area);
  if (!visible.length) return unavailable('web-no-video');
  const contenders = visible.filter(item => item.area * 4 > visible[0].area);
  const playing = contenders.filter(({media}) => !media.paused && !media.ended);
  // Preserve the user's player through pause/ended, not an arbitrary first
  // match from when the rest of the page had not loaded yet.
  const keep = !playing.length && previous?.wasPlaying && previous.href === href &&
    previous.source === previous.media.currentSrc && previous.duration === previous.media.duration;
  const choices = playing.length ? playing : keep && contenders.length > 1
    ? contenders.filter(item => item.media === previous.media) : contenders;
  if (choices.length !== 1) return unavailable('web-ambiguous');
  const {media} = choices[0];
  const {currentSrc: source, duration} = media;
  if (media.srcObject || duration === Infinity || media.error) return unavailable('web-not-vod');
  if (!source || media.readyState < 1 || media.videoWidth <= 0 || media.videoHeight <= 0 ||
      !Number.isFinite(duration) || duration <= 0 || !Number.isFinite(media.currentTime) || media.currentTime < 0) {
    return unavailable('web-loading');
  }
  const same = previous?.media === media && previous.href === href && previous.source === source && previous.duration === duration;
  const context = same ? previous.context : {
    ...webDestination(href), title: url.hostname, episodeKey: 'media:' + fingerprint(source + '\n' + duration),
  };
  return {state: 'ready', site: 'web', media, root: media, href, source, duration, context,
    wasPlaying: !media.paused || Boolean(same && previous.wasPlaying), advanceAfterOutro: true};
}
