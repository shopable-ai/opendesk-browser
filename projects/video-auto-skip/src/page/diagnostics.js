const prefix = '[连播助手][诊断]';
const limit = 200;

// Only the switch is in sessionStorage. Events stay in the browser console.
export function createPlaybackDiagnostics(tab) {
  try {
    if (tab.sessionStorage.getItem('opendesk.video-auto-skip.debug') !== '1') return;
    const document = tab.performance.timeOrigin;
    const bindings = new WeakMap();
    const unbound = {media: 0, seen: new Map()};
    let generation = 0, count = 0;

    return (binding, event, details, {dedupe = false, time} = {}) => {
      if (count > limit) return;
      try {
        let scope = unbound;
        if (binding) {
          scope = bindings.get(binding);
          if (!scope) {
            const label = binding.context?.episode;
            const episode = (typeof label === 'string' || typeof label === 'number') && /^[0-9]{1,6}$/.test(label)
              ? Number(label) : undefined;
            scope = {media: ++generation, episode, seen: new Map()};
            bindings.set(binding, scope);
          }
        }
        if (dedupe) {
          const key = event + ':' + (details?.kind ?? '');
          const signature = JSON.stringify(details);
          if (scope.seen.has(key) && scope.seen.get(key) === signature) return;
          scope.seen.set(key, signature);
        }
        const context = {document, ms: Math.round(tab.performance.now()), media: scope.media, episode: scope.episode};
        const entry = count++ === limit ? {...context, event: 'log-limit', limit} : {...context, event, time, ...details};
        tab.console.debug(prefix, JSON.stringify(entry));
      } catch { /* Observers cannot affect playback. */ }
    };
  } catch { /* Session storage may be unavailable in this document. */ }
}
