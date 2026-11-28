(() => {
  const sidebar = document.querySelector('#opendesk-preview-frame');
  const page = document.querySelector('#pm-preview-page');
  const show = document.querySelector('#pm-preview-open');
  const status = document.querySelector('#pm-preview-status');
  const {scenario} = JSON.parse(document.querySelector('#opendesk-preview-manifest').textContent);
  let revision = 0;
  let value = null;
  let failSave = scenario === 'save-error';
  let failRead = scenario === 'error';
  const etag = () => revision.toString(16).padStart(64, '0');
  function showPage() {
    if (page.hidden) {
      page.src = 'data:text/html;base64,' + JSON.parse(document.querySelector('#pm-preview-page-content').textContent);
      page.hidden = false;
    }
    page.scrollIntoView({block: 'nearest'});
  }
  show.addEventListener('click', showPage);
  document.querySelector('#pm-preview-fail').addEventListener('click', () => {
    if (failRead) {
      failRead = false;
      status.textContent = '已恢复模拟读取；在工具中重试。';
    } else {
      failSave = true;
      status.textContent = '下一次保存将失败。';
    }
  });
  window.addEventListener('message', ({source, data}) => {
    if (!source || (source !== sidebar.contentWindow && source !== page.contentWindow) ||
        data?.type !== 'pm-preview.call' || !Number.isSafeInteger(data.id)) return;
    const {operation, args, id} = data;
    const reply = {type: 'pm-preview.reply', id};
    if (operation === 'currentPage.info') {
      reply.result = scenario === 'permission-denied' ? {status: 'unavailable'} :
        {status: 'available', title: '模拟页面', url: 'https://example.invalid/article'};
    } else if (operation === 'page.request' && args?.operation === 'rules.status') {
      reply.result = {state: 'ready'};
    } else if (operation === 'openOwnPage' && source === sidebar.contentWindow && args?.view === 'rules') {
      showPage();
      reply.result = {opened: true};
    } else if (args?.key !== 'rules') reply.error = 'E_PREVIEW_OPERATION';
    else if (operation === 'storage.get') {
      if (scenario === 'loading') return;
      if (failRead) reply.error = 'E_PREVIEW_READ';
      else reply.result = {value, etag: etag()};
    } else if (operation === 'storage.set') {
      if (args.ifMatch !== etag()) reply.error = 'E_STORAGE_CONFLICT';
      else if (failSave) {
        failSave = false;
        status.textContent = '已模拟保存失败；数据未更改。';
        reply.error = 'E_HOST_STORAGE_WRITE';
      } else {
        value = args.value;
        revision++;
        reply.result = {saved: true, etag: etag()};
      }
    } else reply.error = 'E_PREVIEW_OPERATION';
    source.postMessage(reply, '*');
  });
})();
