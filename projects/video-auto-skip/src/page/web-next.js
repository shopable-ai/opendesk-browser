const nextLabel = /^(?:下一集|下集|下一[条條个個]?(?:视频|視頻|影片)|次の(?:エピソード|動画)|next (?:episode|video))$/i;
const automatic = /自动(?:连播|播放|下一集)|自動(?:連播|播放|下一集|再生)|auto[ -]?(?:play|next)/i;
const excluded = /广告|廣告|下载|下載|预告|預告|(?:^|[^a-z])(?:ads?|adslot|advert|advertisement|sponsored|promo|download|trailer|pagination)(?:[^a-z]|$)/i;

function labels(el) {
  const ids = el.getAttribute('aria-labelledby')?.trim().split(/\s+/) ?? [];
  const referenced = ids.map(id => el.ownerDocument.getElementById(id)?.textContent).join(' ');
  return [el.getAttribute('aria-label'), referenced, el.title, el.innerText ?? el.textContent,
    el.querySelector('img[alt]')?.alt].filter(Boolean).map(s => s.trim().replace(/\s+/g, ' '));
}

function siteHandling(doc) {
  if (doc.querySelector('[data-od-native-next], [data-auto-next="true"], [data-autoplay="true"]')) return true;
  for (const el of doc.querySelectorAll('[aria-checked="true"], [aria-pressed="true"], input[type="checkbox"]:checked')) {
    if (automatic.test([el.id, el.className, ...labels(el), ...Array.from(el.labels ?? [], l => l.textContent)].join(' '))) return true;
  }
  return false;
}

function available(el) {
  if (el.closest('[hidden], [inert], [disabled], [aria-hidden="true" i], [aria-disabled="true" i], .disabled') ||
      ![...el.getClientRects()].some(rect => rect.width > 0 && rect.height > 0) ||
      el.checkVisibility?.({visibilityProperty: true, opacityProperty: true}) === false) return false;
  for (let node = el; node; node = node.parentElement) {
    const style = el.ownerDocument.defaultView.getComputedStyle(node);
    if (style.display === 'none' || style.visibility !== 'visible' || style.opacity === '0' || style.pointerEvents === 'none') return false;
  }
  return true;
}

function destination(link, current) {
  if (!(link instanceof link.ownerDocument.defaultView.HTMLAnchorElement) || /^(?:#|$)/.test(link.getAttribute('href')?.trim() ?? '') ||
      link.matches('[download], [ping], [onclick], [rel~="sponsored" i], [role]:not([role="link" i])')) return null;
  const target = link.getAttribute('target') ?? link.ownerDocument.querySelector('base[target]')?.target;
  if (target && target.toLowerCase() !== '_self') return null;
  for (let node = link; node; node = node.parentElement) {
    if (node.matches('[data-ad], [data-ad-slot]') || excluded.test([node.id, node.className, node.getAttribute('aria-label')].join(' '))) return null;
  }
  // Use the browser's resolved href, including any document base URL.
  const url = URL.parse(link.href);
  if (!url || !/^https?:$/.test(url.protocol) || url.origin !== current.origin || url.username || url.password ||
      (url.pathname === current.pathname && url.search === current.search) || excluded.test(url.pathname + url.search)) return null;
  return url.href;
}

export function nextWebEpisode({href, media}) {
  const doc = media.ownerDocument;
  const denied = {reason: 'next-not-confirmed'};
  const current = URL.parse(href);
  if (!current || !/^https?:$/.test(current.protocol) || current.username || current.password || current.href !== doc.URL) return denied;
  if (siteHandling(doc)) return {reason: 'next-site-handling'};
  let target;
  for (const link of doc.querySelectorAll('a, button, [role="button"], [role="link"]')) {
    const names = labels(link);
    if (!names.some(name => nextLabel.test(name)) || !available(link)) continue;
    if (target || names.some(name => /[\p{L}\p{N}]/u.test(name) && !nextLabel.test(name))) return denied;
    const resolved = destination(link, current);
    if (!resolved) return denied;
    target = {link, href: resolved};
  }
  return target ? {target} : denied;
}
