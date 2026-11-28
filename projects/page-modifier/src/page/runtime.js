import {compileRuleSteps, effectiveRules, LIMITS, normalizeConfig, normalizeHostname, PAGE_STATUS_OPERATION, STORAGE_KEY} from '../rules.js';
import {createDomModifier} from './dom.js';

const POLL_MS = 1000;
const READ_DEADLINE_MS = 3000;
const MAX_RETRY_MS = 8000;
// Exact Page Bridge and Authority error codes; all reads still require live authorization.
const terminalErrors = new Set(['E_DISPOSED', 'E_OWNER', 'E_PERMISSION', 'E_CAPABILITY',
  'E_APP_PAGE_OWNER', 'E_PAGE_AUTHORIZATION', 'E_USER_SCRIPTS_UNAVAILABLE']);

export function createPageModifierRuntime({ui, bridge = globalThis.OpenDeskAppPage,
  doc = globalThis.document, win = doc.defaultView}) {
  if (!bridge?.storage?.get || !bridge?.onRequest) throw new Error('E_PAGE_MODIFIER_BRIDGE');
  const dom = createDomModifier({doc, win, textLimit: LIMITS.text, outputLimit: LIMITS.output});
  let stopped = false, timer = null, flight = null;
  let unsubscribe, cleanup, applied, fingerprint = '[]', delay = POLL_MS;
  let completeFirstRead;
  const ready = new Promise(resolve => { completeFirstRead = resolve; });
  const retired = {state: 'disposed', enabled: false};
  const unavailable = {state: 'unavailable', enabled: false};

  function completeRead(result) {
    completeFirstRead?.(result);
    completeFirstRead = null;
  }

  function dispose() {
    if (cleanup) return cleanup;
    stopped = true;
    if (timer !== null) win.clearTimeout(timer);
    if (flight?.deadline != null) win.clearTimeout(flight.deadline);
    timer = flight = null;
    completeRead(retired);
    try { unsubscribe?.(); }
    finally {
      unsubscribe = null;
      cleanup = dom.dispose();
    }
    return cleanup;
  }

  function applySavedConfiguration(saved) {
    if (!saved || !Object.hasOwn(saved, 'value')) throw new Error('E_PAGE_MODIFIER_STORAGE');
    delay = POLL_MS;
    if (dom.overloaded()) return {state: 'overloaded', enabled: false};
    // designMode is a document property and does not produce an attribute mutation.
    dom.reconcile();
    const hostname = normalizeHostname(win.location.hostname);
    if (typeof saved.etag === 'string' && applied?.etag === saved.etag && applied.hostname === hostname)
      return applied.result;

    const config = normalizeConfig(saved.value);
    const rules = effectiveRules(config, hostname);
    const enabled = rules.length > 0;
    const next = JSON.stringify(rules.map(rule => [rule.find, rule.replace, rule.matchType, rule.caseSensitive]));
    if (next !== fingerprint) {
      dom.setTransform(enabled ? compileRuleSteps(rules) : null);
      fingerprint = next;
    }
    const result = {state: 'ready', enabled};
    applied = {etag: saved.etag, hostname, result};
    return result;
  }

  function clearPolicy() {
    applied = undefined;
    fingerprint = '[]';
    dom.setTransform(null);
    delay = Math.min(MAX_RETRY_MS, delay * 2);
    completeRead(unavailable);
  }

  async function poll() {
    timer = null;
    if (stopped || flight) return;
    if (!ui.active()) return void ui.destroy();
    const request = {expires: win.performance.now() + READ_DEADLINE_MS, deadline: null};
    flight = request;
    function expire() {
      if (request.deadline === null) return;
      win.clearTimeout(request.deadline);
      request.deadline = null;
      if (!ui.active()) ui.destroy();
      else clearPolicy();
      // The SDK read has no cancellation. Keep it as the only outstanding
      // request and discard its result if it ever returns.
    }
    request.deadline = win.setTimeout(expire, READ_DEADLINE_MS);
    try {
      // Every read is checked against this document and its live grant.
      const saved = await bridge.storage.get({key: STORAGE_KEY, withEtag: true});
      if (stopped) return;
      if (!ui.active()) return void ui.destroy();
      if (win.performance.now() >= request.expires) expire();
      if (request.deadline !== null) completeRead(applySavedConfiguration(saved));
    } catch (error) {
      if (!stopped) {
        if (!ui.active() || terminalErrors.has(error?.code)) ui.destroy();
        else if (request.deadline !== null) clearPolicy();
      }
    } finally {
      if (!stopped) {
        if (request.deadline !== null) win.clearTimeout(request.deadline);
        flight = null;
        timer = win.setTimeout(() => { void poll(); }, delay);
      }
    }
  }

  ui.onDispose(dispose);
  try {
    unsubscribe = bridge.onRequest(({operation}) => {
      if (operation !== PAGE_STATUS_OPERATION) throw new Error('E_PAGE_MODIFIER_OPERATION');
      if (stopped) return retired;
      if (dom.overloaded()) return {state: 'overloaded', enabled: false};
      if (completeFirstRead) return {state: 'loading', enabled: false};
      return applied?.result ?? unavailable;
    });
  } catch (error) {
    ui.destroy();
    throw error;
  }
  void poll();
  return Object.freeze({ready, dispose});
}
