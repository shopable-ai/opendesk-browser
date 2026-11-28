// This boundary exists only in the offline preview.
(() => {
  const root = document.querySelector('#tool-root');
  const pending = new Map();
  let next = 0;
  window.addEventListener('message', ({source, data}) => {
    if (source !== parent || data?.type !== 'pm-preview.reply') return;
    const pair = pending.get(data.id);
    if (!pair) return;
    pending.delete(data.id);
    if (data.error) pair.reject(Object.assign(new Error(data.error), {code: data.error}));
    else pair.resolve(data.result);
  });
  function request(operation, args = {}) {
    const id = ++next;
    return new Promise((resolve, reject) => {
      pending.set(id, {resolve, reject});
      parent.postMessage({type: 'pm-preview.call', id, operation, args}, '*');
    });
  }
  Object.defineProperty(globalThis, 'OpenDeskTool', {value: Object.freeze({
    root, request, surface: globalThis.__opendeskPreviewSurface,
    setState() {}, openOwnPage: options => request('openOwnPage', options),
  })});
})();
