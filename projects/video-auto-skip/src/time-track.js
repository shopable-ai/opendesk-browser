import {t} from './i18n.js';

const INSET = 12;
export const ENDPOINTS = ['start', 'end'];
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function mountTimeTrack(template, host, {key, format, commit, refresh}) {
  const track = template.content.firstElementChild.cloneNode(true);
  const line = track.querySelector('.vas-track-line');
  const handles = Object.fromEntries(ENDPOINTS.map(part => [part, track.querySelector('[data-endpoint=' + part + ']')]));
  const ruleName = () => t(key === 'intro' ? 'introName' : 'outroName');
  for (const part of ENDPOINTS) {
    const handle = handles[part];
    handle.id = 'vas-' + key + '-' + part + '-slider';
    handle.setAttribute('aria-describedby', 'vas-window-' + key + ' vas-error-' + key);
  }
  host.append(track);
  let width = 256;
  const document = track.ownerDocument;
  const Observer = document.defaultView.ResizeObserver;
  const observer = Observer && new Observer(([entry]) => {
    const measured = entry.contentRect.width;
    if (measured <= 2 * INSET || width === measured || !points) return;
    width = measured;
    refresh();
  });
  observer?.observe(track);
  let points, window = [0, 1], disabled = true, anchor, suggested = {}, grip;
  const length = () => width - 2 * INSET;
  const x = value => INSET + length() * (value - window[0]) / (window[1] - window[0]);
  const bounds = part => part === 'start' ? [window[0], points.end - 1] : [points.start + 1, window[1]];
  const move = (part, value) => commit(part, clamp(value, ...bounds(part)));
  const localX = event => {
    const box = track.getBoundingClientRect();
    return (event.clientX - box.left) * width / box.width;
  };
  const dragValue = event => Math.round(window[0] + (localX(event) + grip.offset - INSET) * (window[1] - window[0]) / length());
  function clearGrip() {
    grip?.listeners.abort();
    grip = undefined;
  }
  function finishDrag(event) {
    if (grip?.id !== event.pointerId) return;
    try {
      if (!disabled && event.type === 'pointerup') {
        const {part} = grip;
        const value = dragValue(event);
        if (Number.isFinite(value) && (suggested[part] || clamp(value, ...bounds(part)) !== points[part])) {
          move(part, value);
        }
      }
    } finally {
      clearGrip();
      refresh();
    }
  }
  function stopIfButtonReleased(event) {
    if (grip?.id === event.pointerId && event.pointerType === 'mouse' && !(event.buttons & 1)) finishDrag(event);
  }
  track.addEventListener('pointerdown', event => {
    const handle = event.target.closest('[data-endpoint]');
    if (!handle || disabled || grip || event.button !== 0) return;
    const part = handle.dataset.endpoint;
    const offset = x(points[part]) - localX(event);
    if (!Number.isFinite(offset)) return;
    handle.focus({preventScroll: true});
    handle.setPointerCapture(event.pointerId);
    const listeners = new AbortController();
    grip = {part, id: event.pointerId, offset, near: track.dataset.near === 'true', listeners};
    // A terminal event can target the document or another element if capture does not hold.
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      document.addEventListener(type, finishDrag, {capture: true, signal: listeners.signal});
    }
    document.addEventListener('pointermove', stopIfButtonReleased, {capture: true, signal: listeners.signal});
    event.preventDefault();
  });
  track.addEventListener('pointermove', event => {
    if (disabled || grip?.id !== event.pointerId) return;
    const value = dragValue(event);
    if (Number.isFinite(value) && value !== points[grip.part]) move(grip.part, value);
  });
  track.addEventListener('keydown', event => {
    const part = event.target.dataset.endpoint;
    if (!part || disabled || event.altKey || event.ctrlKey || event.metaKey) return;
    const [min, max] = bounds(part);
    const moves = {ArrowLeft: points[part] - 1, ArrowDown: points[part] - 1,
      ArrowRight: points[part] + 1, ArrowUp: points[part] + 1, Home: min, End: max};
    if (!Object.hasOwn(moves, event.key)) return;
    event.preventDefault();
    move(part, moves[event.key]);
  });
  return {
    dispose() {
      clearGrip();
      observer?.disconnect();
    },
    update({range, start, end, suggestions, anchor: bound, locked, invalid}) {
      track.setAttribute('aria-label', t('trackAria', {name: ruleName()}));
      for (const part of ENDPOINTS) {
        handles[part].setAttribute('aria-label', t('handleAria',
          {name: ruleName(), boundary: t(part === 'start' ? 'timeStart' : 'timeEnd')}));
      }
      disabled = locked;
      anchor = bound;
      // Keep the scale stable until the user releases the handle or commits typed text.
      if (!grip) window = range;
      const [min, max] = window;
      const valid = value => Number.isFinite(value) && value >= min && value <= max;
      const b = clamp(Number.isFinite(end) ? Math.floor(end) : (suggestions.end ?? max), min + 1, max);
      const a = clamp(Number.isFinite(start) ? Math.floor(start) : (suggestions.start ?? min), min, b - 1);
      points = {start: a, end: b};
      const near = grip ? grip.near : x(b) - x(a) < 24;
      const center = near ? 26 : 17;
      track.dataset.near = String(near);
      track.dataset.invalid = String(invalid);
      track.setAttribute('viewBox', '0 0 ' + width + ' ' + (near ? 54 : 35));
      line.setAttribute('x2', width - INSET);
      line.setAttribute('y1', center);
      line.setAttribute('y2', center);
      for (const part of ENDPOINTS) {
        const handle = handles[part], value = part === 'start' ? start : end;
        const point = points[part], [low, high] = bounds(part);
        const proposed = !valid(value) || Math.floor(value) !== point;
        const y = near ? center + (part === 'start' ? -12 : 12) : center;
        handle.setAttribute('transform', 'translate(' + x(point) + ' ' + y + ')');
        const bound = part === anchor;
        suggested[part] = suggestions[part] !== undefined;
        handle.setAttribute('data-bound', String(bound));
        handle.setAttribute('data-unset', String(!valid(value)));
        handle.setAttribute('aria-disabled', String(disabled));
        handle.setAttribute('tabindex', disabled ? '-1' : '0');
        handle.setAttribute('aria-valuemin', low);
        handle.setAttribute('aria-valuemax', high);
        handle.setAttribute('aria-valuenow', point);
        handle.setAttribute('aria-valuetext', disabled ? t('sliderUnavailable') : bound ?
          t(part === 'end' ? 'sliderEndBound' : 'sliderIntroBound') : suggested[part] ?
          t('sliderSuggested', {time: format(point)}) : proposed ?
          t('sliderUnset', {time: format(point)}) : format(point));
      }
    },
  };
}
