(() => {
  const tool = globalThis.OpenDeskTool;
  const bundled = __OPENDESK_TOOL_MESSAGES__;
  const check = tool.root.querySelector('.new-chat-help button');
  const status = tool.root.querySelector('.new-chat-help [role="status"]');
  let generation = 0;
  function render() {
    const catalog = tool.messages ?? bundled;
    const {sourceLocale, messages} = catalog;
    const locale = tool.locale ?? sourceLocale;
    tool.root.querySelector('.new-chat-guide').lang = locale;
    for (const node of tool.root.querySelectorAll('[data-message]')) {
      const key = node.dataset.message;
      node.textContent = messages[locale]?.[key] ?? messages[sourceLocale][key];
    }
  }
  function show(key) {
    status.dataset.message = key;
    check.disabled = key === 'checking';
    render();
  }
  function recovery(code) {
    switch (code) {
      case 'E_PERMISSION':
      case 'E_SITE_GRANT_REQUIRED': return 'siteAccess';
      case 'E_USER_SCRIPTS_UNAVAILABLE': return 'scriptsUnavailable';
      case 'E_APP_PAGE_ACTIVATION_REQUIRED': return 'registrationPending';
      case 'E_APP_PAGE_OWNER':
      case 'E_PAGE_INSTALLATION':
      case 'E_TOOL_DISABLED': return 'checkInstall';
      case 'E_APP_PAGE_NOT_READY':
      case 'E_APP_PAGE_RELOAD_REQUIRED': return 'reloadPage';
      case 'E_DOCUMENT_STALE':
      case 'E_DOCUMENT_UNRESOLVED':
      case 'E_NO_ACTIVE_TAB':
      case 'E_UNSUPPORTED_SCHEME':
      case 'E_INCOGNITO': return 'choosePage';
      default: return 'checkUnknown';
    }
  }
  check.addEventListener('click', async () => {
    if (check.disabled) return;
    const current = generation;
    show('checking');
    let result;
    try {
      const reply = await tool.request('page.request', {operation: 'newChat.status', payload: {}});
      result = reply?.attached === true ? 'attached' : reply?.attached === false ? 'noButton' : 'checkUnknown';
    } catch (error) {
      result = recovery(error?.code);
    }
    if (current === generation) show(result);
  });
  tool.root.addEventListener('opendesk-page-changed', () => {
    generation++;
    show('accessGuide');
  });
  render();
  tool.onLocaleChange?.(render);
})();
