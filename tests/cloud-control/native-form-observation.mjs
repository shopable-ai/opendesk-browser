import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {evaluate} from '../framework/sidebar-native-session.mjs';

const formURL = 'http://127.0.0.1:43111/demo-form.html';

// Runs in the already-open test Side Panel. The injected function only reads
// the fixture's marker. Chrome targets the original document, even when the
// same tab commits another navigation to the exact same URL.
async function armInPanel(key, expectedURL) {
  if (await chrome.tabs.getCurrent()) throw Error('Expected a native Side Panel');
  const contexts = await chrome.runtime.getContexts({contextTypes:['SIDE_PANEL'], documentUrls:[location.href]});
  if (contexts.length !== 1) throw Error('Side Panel identity is unavailable');
  const origin = new URL(expectedURL).origin;
  if (!await chrome.permissions.contains({origins:[origin + '/*']})) throw Error('Fixture site permission is unavailable');

  const pending = new Set();
  const reads = [];
  let attempts = 0;
  let failures = 0;

  async function capture({tabId, frameId, documentId, url}) {
    const target = {tabId, frameId, documentId, url};
    const locate = async () => (await chrome.webNavigation.getAllFrames({tabId})).find(frame => frame.frameId === frameId);
    const matches = frame => frame?.frameId === frameId && frame.documentId === documentId &&
      frame.url === expectedURL && frame.documentLifecycle === 'active' && !frame.errorOccurred;
    const before = await locate();
    if (!matches(before)) throw Error('Form document changed before the read');
    const injected = await chrome.scripting.executeScript({
      target:{tabId, documentIds:[documentId]},
      world:'ISOLATED',
      func: () => ({url:location.href, markers:[...document.querySelectorAll('script[data-opendesk-proof]')]
        .map(element => element.getAttribute('data-opendesk-proof'))}),
    });
    const after = await locate();
    const receipt = injected[0];
    if (!matches(after) || injected.length !== 1 || receipt.frameId !== frameId || receipt.documentId !== documentId ||
        receipt.result?.url !== url || receipt.result?.markers?.length !== 1) throw Error('Form document read mismatch');
    reads.push({target, before, after, receipt});
  }

  function onDocument(details) {
    if (details.frameId !== 0 || details.documentLifecycle !== 'active' || details.url !== expectedURL) return;
    attempts++;
    if (attempts > 32) return;
    const task = capture(details).catch(() => { failures++; });
    pending.add(task);
    void task.finally(() => pending.delete(task));
  }

  chrome.webNavigation.onDOMContentLoaded.addListener(onDocument, {url:[{urlEquals:expectedURL}]});
  globalThis[key] = async () => {
    chrome.webNavigation.onDOMContentLoaded.removeListener(onDocument);
    delete globalThis[key];
    await Promise.all(pending);
    return {reads, attempts, failures};
  };
  return {extensionId:chrome.runtime.id, panelDocumentId:contexts[0].documentId};
}

export async function armNativeFormObservation(client, panelSession, extensionId) {
  const key = 'opendesk-test-native-form-' + randomUUID();
  const context = await evaluate(client,
    '(' + armInPanel.toString() + ')(' + JSON.stringify(key) + ',' + JSON.stringify(formURL) + ')', panelSession);
  assert.equal(context?.extensionId, extensionId, 'Unexpected Side Panel extension');
  assert.ok(context.panelDocumentId, 'Native Side Panel document ID is missing');
  return {
    async finish() {
      const evidence = await evaluate(client, 'globalThis[' + JSON.stringify(key) + ']()', panelSession);
      assert.ok(evidence && evidence.attempts <= 32, 'Form observation window unavailable or exceeded');
      return {...context, ...evidence};
    },
  };
}
