import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';

const read = path => readFileSync(resolve(process.cwd(), path), 'utf8');

function listJsFiles(dir) {
  const results = [];
  for (const entry of readdirSync(resolve(process.cwd(), dir), {withFileTypes: true})) {
    const full = `${dir}/${entry.name}`;
    if (entry.isDirectory()) results.push(...listJsFiles(full));
    else if (/\.(?:js|mjs|ts|tsx|css)$/.test(entry.name)) results.push(full);
  }
  return results;
}

test('src/page-events is stripped of hardcoded search/page scripts and detached diagnostic tail', () => {
  const ingress = read('src/page-events/web-task-ingress.js');
  const siteCatalog = read('src/page-events/site-catalog.js');
  assert.ok(!ingress.includes("kind==='diagnostic-read'") && !ingress.includes("kind==='diagnostic-verify'") &&
    !ingress.includes("kind==='diagnostic-simulate'"), 'web-task-ingress.js must detach diagnostic-* tail');
  assert.ok(!ingress.includes('chatgpt-trigger-diagnostics.js'), 'web-task-ingress.js must not import trigger-diagnostics directly');
  for (const file of listJsFiles('src/page-events')) {
    const code = read(file);
    assert.ok(!code.includes('baidu.search.top3') && !code.includes('google.search.top3') && !code.includes('page.read.fixed'),
      `${file} must not hardcode search or page-read script IDs`);
  }
  // ChatGPT permanent generic isolation remains enforced in site-catalog.js:9-11
  assert.ok(siteCatalog.includes('https://chatgpt.com') && siteCatalog.includes('ChatGPT'),
    'site-catalog.js must permanently block https://chatgpt.com from generic adapter');
});

test('src/platform is stripped of WebFlow/script coupling with explicit narrow exemptions only', () => {
  const exemptions = new Set([
    'src/platform/tasks/builtin-releases.js',
    'src/platform/host/send-queue-admission.js'
  ]);
  for (const file of listJsFiles('src/platform')) {
    if (exemptions.has(file)) continue;
    const code = read(file);
    assert.ok(!code.includes('projects/webflow'), `${file} must not import projects/webflow`);
    assert.ok(!code.includes('baidu.search.top3') && !code.includes('google.search.top3') && !code.includes('page.read.fixed'),
      `${file} must not hardcode site scripts`);
  }
  // Verify browser.events.read / close remains untouched and reserved for network observation
  const sdkContract = read('src/framework/sdk/browser-contract.js');
  assert.ok(sdkContract.includes('browser.events.read') && sdkContract.includes('browser.events.close'),
    'browser.events.read/close must stay intact in SDK contract');
  assert.ok(!sdkContract.includes('webflow'), 'browser-contract.js must not couple to WebFlow');
});

test('src/sw.js enforces top-level synchronous fences and static R1.1/coordinator wiring without script hardcodes', () => {
  const sw = read('src/sw.js');
  const fencePos = sw.indexOf('const swFenceEpochs=');
  const brokerPos = sw.indexOf('foundation = createFoundationBroker(');
  assert.ok(fencePos > 0 && brokerPos > fencePos, 'swFenceEpochs must be allocated synchronously before foundation');
  assert.ok(sw.includes("import {createWebFlowCoordinator} from '../projects/webflow/trusted/workflow-coordinator.js'"));
  assert.ok(sw.includes("import {createChatGPTTriggerObservations,createWebFlowDiagnosticsHost} from '../projects/webflow/trusted/chatgpt-trigger-diagnostics.js'"));
  assert.ok(sw.includes('workflowCoordinator.onStartup()'));
  assert.ok(!sw.includes('baidu.search.top3') && !sw.includes('google.search.top3') && !sw.includes('page.read.fixed'));
  assert.ok(!sw.includes('handoff.v3'));
});

test('src/native-agent live V2 paths remove single-version blocks and paired-exempt legacy compatibility', () => {
  const v2Entry = read('src/native-agent/webflow-v2-entry.js');
  const v2Target = read('src/native-agent/webflow-v2-target.js');
  const adapter = read('src/native-agent/chatgpt-background-adapter.js');
  const gate = read('src/native-agent/chatgpt-bridge-trigger-gate.js');
  const settings = read('src/native-agent/settings.js');
  const bridgeHost = read('src/native-agent/chatgpt-fixed-bridge-host.js');
  for (const [name, code] of [['webflow-v2-entry', v2Entry], ['webflow-v2-target', v2Target],
    ['chatgpt-background-adapter', adapter], ['chatgpt-bridge-trigger-gate', gate]]) {
    assert.ok(!code.includes('baidu.search.top3') && !code.includes('google.search.top3') && !code.includes('page.read.fixed'),
      `${name} must not hardcode search/page scripts`);
  }
  assert.ok(!adapter.includes("!== '0.2.3'") && !adapter.includes("!=='0.2.3'"), 'chatgpt-background-adapter must not reject 0.2.3');
  assert.ok(!v2Target.includes('REVIEWED_BUILTIN_TASK_RELEASES'), 'webflow-v2-target must not hard-pin builtin releases');
  assert.ok(!settings.includes('Web Flow 本机 Codex'), 'native settings must not brand Local Codex as Web Flow');
  // Preserve cryptographic pins in installed-result.js and adapter v0.3
  const installedResult = read('task-packs/chatgpt.conversation.create/contracts/installed-result.js');
  const v3Adapter = read('projects/webflow/trusted/chatgpt-result-adapter-v0.3.js');
  assert.ok(installedResult.includes('REVIEWED_BUILTIN_TASK_RELEASES'), 'installed-result.js must preserve cryptographic pins');
  assert.ok(v3Adapter.includes('REVIEWED_BUILTIN_TASK_RELEASES'), 'chatgpt-result-adapter-v0.3.js must preserve cryptographic pins');
  // Bridge host preserves legacy R11/R20 TASKS table only, delegating installed results through reviewedChatGPTResultAdapter
  assert.ok(bridgeHost.includes('verifyInstalledChatGPTResultIfSupported'));
  assert.ok(bridgeHost.includes('E_BRIDGE_LIMIT'));
});

test('src/ui and src/ui/react are completely decoupled from WebFlow slots, CSS, and Baidu special cases', () => {
  const workbench = read('src/ui/task-workbench.js');
  const toolShellJs = read('src/ui/tool-shell.js');
  const toolShellCss = read('src/ui/tool-shell.css');
  const routes = read('src/ui/app-page-routes.js');
  const mainTsx = read('src/ui/react/main.tsx');
  const appShell = read('src/ui/react/app-shell.tsx');
  const providerSettings = read('src/ui/react/components/provider-settings.tsx');
  const sheet = read('src/ui/react/tabs/task-run-sheet.tsx');
  const mySections = read('src/ui/react/tabs/my-sections.tsx');
  const hostCss = read('projects/webflow/trusted/host.css');

  for (const [name, code] of [['tool-shell.js', toolShellJs], ['main.tsx', mainTsx],
    ['app-shell.tsx', appShell], ['provider-settings.tsx', providerSettings]]) {
    assert.ok(!code.includes('webflowAuto') && !code.includes('WebflowAuto') && !code.includes('WebflowLocalCodex'),
      `${name} must not reference webflowAuto / WebflowAuto / WebflowLocalCodex`);
  }
  assert.ok(!toolShellJs.includes('webflowRefreshHeld') && !toolShellJs.includes('beforeWebflowEffect'));
  assert.ok(!toolShellCss.includes('.webflow-main-tabs') && !toolShellCss.includes('.webflow-diagnostic-'));
  assert.ok(hostCss.includes('.webflow-main-tabs') && hostCss.includes('.webflow-diagnostic-'));
  assert.ok(!routes.includes('projects/webflow'), 'app-page-routes.js must not statically import webflow');
  assert.ok(routes.includes('registerAppPageRoute'), 'app-page-routes.js must expose registerAppPageRoute');
  for (const sym of ['BUILTIN_TASK_RELEASES', 'baiduRunRelease', 'baiduLegacyRelease', 'baiduRunPresentation', 'legacyBaiduParams', 'baidu.search.top3']) {
    assert.ok(!workbench.includes(sym) && !sheet.includes(sym) && !mySections.includes(sym),
      `Task workbench/React UI must not contain ${sym}`);
  }
});

test('projects/webflow obeys dynamic FR-03 UI and R12.1 / v2 protocol boundaries', () => {
  const mainJs = read('projects/webflow/src/ui/main.js');
  const config = JSON.parse(read('projects/webflow/tool.config.json'));
  const coordinator = read('projects/webflow/trusted/workflow-coordinator.js');
  assert.ok(!mainJs.includes('const PINNED='));
  assert.ok(mainJs.includes("request('tasks.list'"));
  assert.ok(mainJs.includes("request('tasks.configure'"));
  assert.ok(!mainJs.includes('tasks.start'));
  assert.ok(!config.delegatedTasks && config.capabilities.includes('tasks.list'));
  assert.ok(coordinator.includes('GATED_BY_R12_1_PRODUCT_DECISION'));
  assert.ok(coordinator.includes('webflow.task.intent.v2') && coordinator.includes('opendesk.workflow.handoff.v2'));
  assert.ok(coordinator.includes('WORKFLOW_HANDOFF_V2_PROTOCOL') &&
    coordinator.includes("edge.protocol === 'opendesk.workflow.handoff.v3'"));
});
