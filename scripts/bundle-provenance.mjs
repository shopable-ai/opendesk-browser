// Fixed-entry source admission and optional build evidence. Never emitted into
// dist or imported by extension code; serve must enforce the same source gate.
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {readFileSync,realpathSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {transformSync} from 'esbuild';
import postcss from 'postcss';
import {resolve,relative,sep,isAbsolute,dirname} from 'node:path';
import {BUILTIN_CATALOG} from '../src/libs/catalog.js';
import {FIXED_OUTPUTS} from './build-contract.mjs';

// Exactly two audited first-party Time Review UI files are compiled into the
// existing trusted sidebar-tool-host entry. Never allow arbitrary examples,
// installed packages or remote/user sources. Each source is pinned to its
// reviewed Git blob; edits require an explicit build-boundary review. The
// separate runtime admission validates the actual reviewed installation.
const compiledTimeReviewInputs=Object.freeze({
  'projects/time-review/src/index.html':'fcaec7808b606c8f4484e20bd4c82a7d66e66fa5',
  'projects/time-review/src/main.js':'c0d8dc0ce6d42a0ff08ce8012dec3e66a2840ed0'
});
// Fixed Task packages are JSON data consumed by the original Task installer.
// Their sourceUtf8 stays frozen data; only Controller may execute it after
// installation and run authorization. Never admit their JS source modules.
const packagedTaskInputs=Object.freeze({
  'task-packs/baidu.search/releases/baidu.search.top3.v1.opendesk-task.json':'627a671c3673985e5ed2f434f584cc8ca340698b',
  'task-packs/google.search/releases/google.search.top3.v1.opendesk-task.json':'acc7df905e0376a94385b7176c34a4081c536612'
});
// Queue Page source and assets are statically compiled into the two scoped
// Content entries. Sidebar source and installation JSON stay outside both.
// 2026-11-23 review: cache recovery details and explicit local backup UI.
// 2026-11-24 review: Gemini empty cue, route-scoped display and persisted turn admission.
// 2026-11-24 review: align the queue with the visible composer top edge.
// 2026-11-24 review: bind Gemini native Stop completion to its persisted turn.
// 2026-11-24 review: wait for DeepSeek's first conversation and isolate paused queues during route changes.
// The fixed Page entry now uses the same site admission as the authority, restoring ChatGPT.
// 2026-11-24 review: mount DeepSeek home only under the new reviewed rule; native send still creates the conversation.
// 2026-11-24 review: preserve the composer width when a draft wraps.
// 2026-11-24 review: hide routine reply wait notices without changing send guards.
// 2026-11-24 review: one crown in the native bottom controls, with separate editor space.
// 2026-11-24 review: all queue buttons match the native action; keep the crown inside overflow clips.
// 2026-11-25 review: the fixed Page status reports the existing 1.0.0 package version.
// 2026-11-26 review: an empty composer crown click checks the existing queue.
// 2026-11-26 review: ChatGPT home submits the native first draft once; receipts gate the queue.
// 2026-11-27 review: preserve the checked-in recovery editor and accept verified ChatGPT draft handoffs.
// Idle crowns submit the native draft in place and keep the admission gate for later queue items.
// Background wakeups reuse the current document grant and stable composer checks.
// 2026-11-29 review: retain unknown send records, restore drafts to the native composer, and reuse Page Toast.
// 2026-12-06 review: use Page Toast for recovery reasons and receipts; keep explicit backup and acknowledgement controls.
// 2026-12-14 review: verify same-conversation receipts across transcript and composer remounts.
// 2026-12-14 review: preserve verified paused handoffs and recognize Gemini's localized Send.
// 2026-12-14 review: recognize DeepSeek's live CSS Copy action within the completed reply.
// 2026-12-14 review: preserve verified Gemini handoffs from pending request through reply completion.
// 2026-12-14 review: settle DeepSeek busy handoffs from trusted input in the same empty editor.
const compiledSendQueueInputs=Object.freeze({
  'projects/ai-send-queue/assets/crown-premium.webp':'12d8a1f4a12381592be197a8eb5644663b146c29',
  'projects/ai-send-queue/assets/queue.css':'ba7d667126f22432655bf614f2b60a09509c4691',
  'projects/ai-send-queue/src/page/cache.js':'6b3845894d3de10a31d525236ae6d060613cc035',
  'projects/ai-send-queue/src/page/engine.js':'470e1a8adc81e76cac2fb983d2aec5455c4989cc',
  'projects/ai-send-queue/src/page/main.js':'f44f8c97b11d2349900808f00eb0072e2876b520',
  'projects/ai-send-queue/src/page/site.js':'f659943cde65eed6ffd9ca60b779922d7ebc5e58',
  'projects/ai-send-queue/src/page/status.js':'29eeba3dca2fe26aaae0e2e9cb0dca00b8f4bd92',
  'projects/ai-send-queue/src/page/view.js':'741879eeb4b91a9a14d9249a151cdd8749487cd7',
  'projects/ai-send-queue/trusted/fixed-page.js':'dc758bbc7d6cdfa65fd78d559943a78b8da814d9'
});
function reviewedCompiledSendQueue(target,path,root){
  if(!['agents/chatgpt-fixed-bridge.js','agents/gemini-fixed-send-queue.js'].includes(target)||
    !Object.hasOwn(compiledSendQueueInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted Send Queue source must not be a symlink: '+path);
  const bytes=readFileSync(file),hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledSendQueueInputs[path])throw Error('Trusted Send Queue source changed; review and re-pin before fixed build: '+path);
  return hash;
}
function reviewedPackagedTask(target,path,root){
  if(target!=='sw.js'||!Object.hasOwn(packagedTaskInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Packaged Task data must not be a symlink: '+path);
  const bytes=readFileSync(file),hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==packagedTaskInputs[path])throw Error('Packaged Task data changed; review and re-pin before fixed build: '+path);
  return hash;
}
// Web Flow's trigger policy is pure data validation; only its compiled settings
// component enters the trusted shell. Installed sandbox JSON cannot replace either.
const compiledWebFlowInputs=Object.freeze({
  // Only the fixed fact declaration and in-memory counter. The installed
  // example's HTML and JS remain isolated in the regular tool sandbox.
  'examples/sidebar-tools/reply-counter-x/declared-fact.js':'1c122fd77883ddbacd47cf12040b89e9b968cf03',
  'projects/webflow/src/document-subscription.js':'45d8c68b3025dcf0607fbab25906415bd0be93ab',
  'projects/webflow/trusted/core-runtime-health.js':'a29c396b3ca0cb8ed6557935f56870215965e149',
  'projects/webflow/trusted/script-bindings.js':'d64d66e99c8c970496963aec92da90a25ec67b1d',
  // Reconcile missing dependencies and uncertain B/C runs against the original Authority journal.
  'projects/webflow/trusted/workflow-coordinator.js':'07babe43f98eb712989020053dfa9c299db94593',
  'projects/webflow/trusted/task-records.js':'f0a50ae549af1c1a0321c7295f4bf9fdd612ddf7',
  // Reviewed compatibility fence: read old AppStorage under the original
  // lifecycle lock before Authority admission; no execution or data writes.
  // Reviewed original shared-sheet lock/UNKNOWN guard; no migration or replay.
  'projects/webflow/trusted/task-run-recovery.js':'21bac4fbeb97923ddfc50f2ceb6fddd229f64496',
  'projects/webflow/src/auto-grants.js':'1b723b454a2d471be1ea5d98502c82c6fb65d70c',
  // Reviewed workflow capability bundle: shared only by the original SW
  // transaction owner and its trusted Side Panel review Host.
  'projects/webflow/trusted/issue-workflow-authorization.js':'5d33a73888655b0e053adb0638e39fcdec8698a7',
  // R10: only the audited SW composition may import the business grant adapter.
  'projects/webflow/trusted/issue-workflow-auth-host.js':'9d98371cc66ff965e777b4292eb5dfd2bf1a3e08',
  // Reviewed bounded keyword policy shared by the ledger and compiled controls.
  'projects/webflow/src/authorization-policy.js':'bb508189bdbbfe403707febbb36bb49d07d476c7',
  // R0 reviewed: structural WebFlow V1/V2 candidate parser, not DOM, Host or Authority.
  // Pure schema parser also enters the fixed ChatGPT Content bridge and the
  // Native Settings Workspace reader through reviewed chatgpt-task-request imports.
  // Neither site display nor Workspace parsing grants Task execution.
  'projects/webflow/src/task-intent-contract.js':'33ed8e76628b067c7bed51001175979db07146f4',
  // Reviewed fixed ChatGPT site adapter/retired UI, only in the isolated fixed Content entry.
  // 2026-11-09 reviewed UNKNOWN diagnostics and before-click cancellation;
  // exact Host/SW ownership, after-click no-replay and safe-refresh fences remain.
  // Reviewed optional display adapter init/dispose; Task bridge is unchanged.
  // R1.1 reviewed read-only Worker probe and isolation of optional file intent startup.
  // Fixed-page observations and a diagnostic probe isolated from the refresh challenge.
  'projects/webflow/trusted/chatgpt-bridge-page.js':'a55e36a7907729a74d1a1c1c174f68e6d17ac10f',
  'projects/webflow/trusted/legacy-chatgpt-panel.js':'c25df281a5df633afad53c94c8dc1ad04ba1d0da',
  // Reviewed read-only display preference; no Task dispatch or grant writes.
  'projects/webflow/trusted/page-panel-ui.js':'4ba1e76028ed9afee2692e5853d08df5d360af87',
  // Reviewed fixed Side Panel controls and exact-document projection; never loaded from tool JSON.
  // 2026-11-09 reviewed prompt-only follow-up: readable intent then one JSON
  // candidate. 2026-11-10: installed Schema optional-default comparison; exact
  // identity, required inputs, fixed values and original candidate bytes remain fenced.
  // 2026-11-11: stable loading/control slot and persistent emergency management;
  // original native gestures, authority and unknown-result fences are unchanged.
  // 2026-11-15 reviewed: remove the unrelated file experiment link from both
  // runtime/settings summaries; original Task controls and admission stay unchanged.
  // 2026-11-30 reviewed: the existing local Codex Options shortcut appears in Web Flow settings.
  // Developer diagnostics displays the verified, redacted snapshot and allows
  // copying a single projected event through the same read fence as the log.
  // Developer workspace tabs project existing presentation-only navigation.
  // 2026-12-10 reviewed: return null when hidden while preserving hooks, and
  // retain showExecutionTab and legacy 0.2.0/0.2.1 review rules in ChatGPT copy.
  'projects/webflow/trusted/AutoSettings.tsx':'ea3f0311f511a8a5f0e90da74461510475164831',
  'projects/webflow/trusted/Diagnostics.tsx':'e60cf4a838e4670becf7e98d9059ba6366e28f88',
  'projects/webflow/trusted/useDiagnostics.ts':'6e54fbdf7f9521fd1136488c28b99268a8194518',
  'projects/webflow/trusted/chatgpt-trigger-diagnostics.js':'83369fb0ce03020b24e155c97630fef5fd126a0e',
  // Reviewed read-only projection: correlate the same request, prefer its Run,
  // distinguish reserved IDs/persistence/delivery/release; UNKNOWN never replays.
  // Reviewed same-receipt, owner-bound Toast projection; execution stays unchanged.
  // R11: distinguish the exact 0.2 send/B-to-A review from unsubmitted drafts.
  // R7: original-request draft-only review and verified draft receipt.
  'projects/webflow/trusted/CurrentTask.tsx':'985348264c5e953c5844beeec7dd0dc6472cb314',
  // Reviewed display-only scripts route, consumed by the same fixed tool shell.
  'projects/webflow/src/ui/app-page-routes.js':'04468dd893393f82482123355243d8cdad4b1fb7',
  'projects/webflow/trusted/RuntimePanel.tsx':'76e8ba1973486b77aefbacb03cb8cd83155ce17f'
});
function reviewedCompiledWebFlow(target,path,root){
  if(!Object.hasOwn(compiledWebFlowInputs,path))return null;
  const workerOnly=path==='projects/webflow/trusted/core-runtime-health.js'||
    path==='projects/webflow/trusted/script-bindings.js'||
    path==='projects/webflow/trusted/task-records.js'||
    path==='projects/webflow/trusted/issue-workflow-auth-host.js'||
    path==='projects/webflow/trusted/workflow-coordinator.js';
  const siteAdapter=path==='projects/webflow/trusted/chatgpt-bridge-page.js'||
    path==='projects/webflow/trusted/legacy-chatgpt-panel.js'||
    path==='projects/webflow/trusted/page-panel-ui.js';
  const taskIntent=path==='projects/webflow/src/task-intent-contract.js';
  const allowed=path==='examples/sidebar-tools/reply-counter-x/declared-fact.js'||
    path==='projects/webflow/src/document-subscription.js'?
    ['sw.js','agents/chatgpt-fixed-bridge.js'].includes(target):workerOnly?target==='sw.js':
    (path==='projects/webflow/trusted/issue-workflow-authorization.js'||
      path==='projects/webflow/trusted/chatgpt-trigger-diagnostics.js')?
    ['sw.js','ui/tool-shell.js'].includes(target):
    taskIntent?['sw.js','ui/tool-shell.js','agents/web-task-content.js',
      'agents/chatgpt-fixed-bridge.js','native-agent/settings.js'].includes(target):
    path==='projects/webflow/trusted/task-run-recovery.js'?target==='sw.js':siteAdapter?target==='agents/chatgpt-fixed-bridge.js':
    path.startsWith('projects/webflow/trusted/')||path==='projects/webflow/src/ui/app-page-routes.js'?target==='ui/tool-shell.js':
      ['sw.js','ui/tool-shell.js','agents/chatgpt-fixed-bridge.js'].includes(target);
  if(!allowed)return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted Web Flow source must not be a symlink: '+path);
  const bytes=readFileSync(file),hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledWebFlowInputs[path])throw Error('Trusted Web Flow source changed; review and re-pin before fixed build: '+path);
  return hash;
}
// Only the app-owned display route is fixed shell code. Its Sidebar and Page
// runtime are still installed from the reviewed package and run in their own worlds.
function reviewedPageModifierRoute(target,path,root){
  if(target!=='ui/tool-shell.js'||path!=='projects/page-modifier/src/app-page-routes.js')return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Page Modifier route must not be a symlink: '+path);
  const bytes=readFileSync(file),hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!=='0fa484f8dca48a30d79a94588df45b3bf1551c69')throw Error('Page Modifier route changed; review and re-pin before fixed build: '+path);
  return hash;
}
// Subagent's original-Result projection is fixed SW code. The Page Program
// receives only the original Authority's verified projection; package contents
// cannot replace this adapter or import Host/Controller functionality.
const compiledSubagentResultInputs=Object.freeze({
  'projects/subagent/trusted/page-task-result.js':'16dda6e9a439dedb340e33874f1062bdfeaf8147',
  'projects/subagent/trusted/result.js':'1d3cf5e91710b1493f0d1e83e3a3f9a6908e0057',
  'projects/subagent/src/contract.js':'c394ad1d5dfb7271ec2a23d428e7605030da7664'
});
function reviewedCompiledSubagentResult(target,path,root){
  if(target!=='sw.js'||!Object.hasOwn(compiledSubagentResultInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted Subagent result source must not be a symlink: '+path);
  const bytes=readFileSync(file),hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledSubagentResultInputs[path])
    throw Error('Trusted Subagent result source changed; review and re-pin before fixed build: '+path);
  return hash;
}
// The image bridge is first-party Web Flow business code over the original
// WebFlow R1/R2 media bytes belong only to extension-owned Settings and the
// original SW Host. These are immutable reviewed Git blobs, never untrusted Task
// code, and may not enter Content, Page Relay, Side Panel or other bundles.
const compiledWebflowMediaInputs=Object.freeze({
  'projects/webflow/trusted/media-vault.js':'947d388ab521bb08845d69fac6bee74e6d0c73e2',
  'projects/webflow/trusted/media-vault-settings-ui.js':'2befa6909a9f9163e59036d8a80cb713e07a6cae'
});
function reviewedCompiledWebflowMedia(target,path,root){
  const allowed=path==='projects/webflow/trusted/media-vault.js'?
    ['sw.js','native-agent/settings.js'].includes(target):
    path==='projects/webflow/trusted/media-vault-settings-ui.js'&&target==='native-agent/settings.js';
  if(!allowed||!Object.hasOwn(compiledWebflowMediaInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('WebFlow media trusted source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledWebflowMediaInputs[path])
    throw Error('WebFlow media trusted source changed; review and re-pin before fixed build: '+path);
  return hash;
}
// The image bridge is first-party Web Flow business code over the original
// Native transport. Exact blobs enter only the original transport/settings;
// no installed tool, page or sandbox receives this filesystem capability.
const compiledChatGPTImageInputs=Object.freeze({
  // Reviewed import-only separation: Native image helpers use the original
  // generic ChatGPT document reader, without importing Task admission policy.
  'projects/webflow/trusted/chatgpt-images.js':'f80b8e57b541aea6f44d1c85994cc98791d42f0f',
  'projects/webflow/trusted/chatgpt-image-page.js':'ae234cd786494feaa4ac3d5aac708e41df174198',
  'projects/webflow/trusted/chatgpt-images-ui.js':'f68a49905b2870b7f1fd9be4691d1e26d4196ed8'
});
function reviewedCompiledChatGPTImages(target,path,root){
  if(!Object.hasOwn(compiledChatGPTImageInputs,path)||
    !(target==='native-agent/settings.js'||target==='native-agent/transport.js'&&!path.endsWith('-ui.js')))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted ChatGPT image source must not be a symlink: '+path);
  const bytes=readFileSync(file),hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledChatGPTImageInputs[path])throw Error('Trusted ChatGPT image source changed; review and re-pin before fixed build: '+path);
  return hash;
}
// Fixed Web Flow file handling reuses the image gate's exact source/blob checks.
// Each source has only its actual static consumers; installed packages and
// arbitrary project files never inherit this compiled-source admission.
// Only these two audited, fixed-compiled cross-consumer business validators
// may enter the trusted SW/Task UI. No installed Task JS, dynamic validator,
// arbitrary new Task pack or unrelated target receives this trust.
const compiledIndependentTaskResultInputs=Object.freeze({
  'task-packs/chatgpt.conversation.create/contracts/result-v2.js':'f7d70b85778c91cf6e77043777606fb65456d0bc',
  'task-packs/chatgpt.conversation.create/contracts/installed-result.js':'d657cfffd071b154106928cc2b279e17504c9ac7'
});
function reviewedIndependentTaskResult(target,path,root){
  if(!['sw.js','ui/tool-shell.js'].includes(target)||
    !Object.hasOwn(compiledIndependentTaskResultInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Independent Task result contract must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledIndependentTaskResultInputs[path])
    throw Error('Independent Task contract changed; review and re-pin before fixed build: '+path);
  return hash;
}

const compiledChatGPTFilesInputs=Object.freeze({
  'projects/webflow/trusted/chatgpt-files-service.js':'f9f9ad7f2e8883181eb86e694e874a9f4246c3d3',
  'projects/webflow/trusted/chatgpt-files-controller.js':'dc12c02718031350a6170aac73f95655a7218efb',
  'projects/webflow/trusted/chatgpt-project-policy.js':'647fcd233f662e9239c46d348205329b39db15e9',
  'projects/webflow/trusted/chatgpt-file-intent-page.js':'5de3861f877efc97235f1831c7d6826c16ac8c80',
  'projects/webflow/trusted/chatgpt-files-settings-ui.js':'2553160d9625c694a3ea77537daa4e83aac8a558',
  'projects/webflow/trusted/chatgpt-files-ui.js':'6f19ea933b4eaf1e7f7274bb8629d55545529d5a',
  // The file hint gate needs only the shared URL helper, never Task policy.
  'projects/webflow/trusted/chatgpt-file-intent-gate.js':'cac31e1824b7e9dcc2fdc8c2bd0078fd75d8d866',
  'projects/webflow/trusted/chatgpt-files-config.js':'622509c3ecf38fa40b32275b705e068a49c6c530',
  'projects/webflow/trusted/chatgpt-files.html':'b8a723d99b97130a9f3fb7f75f2a9e29b34977e8',
  // Reviewed display-only correction: a Stop acknowledgement does not prove rollback.
  'projects/webflow/trusted/chatgpt-project-runtime-ui.js':'33ca63abba0fa7453902f4713bfd856a25596ab8',
  'projects/webflow/trusted/chatgpt-conversation-route.js':'f876008c129faf7e9753d65fa5879b72552f2378',
  // Reviewed pure result validation/formatting, including strict string IDs.
  // Its existing Host consumers alone may compile it; no Content/Native entry.
  'projects/webflow/src/chatgpt-conversation-result.js':'318ea6085f7a050b9172c710683d4818145b2d96',
  // Fixed-compiled ChatGPT Task 0.2.0 business-result registry: immutable
  // release identity, retained B provenance and no dynamic package validators.
  'projects/webflow/trusted/chatgpt-result-adapter.js':'fc5467316dd0d27fae6a0c94e633afcc5e45c897',
  // 0.3 is opt-in and cannot claim a completed A/B workflow from a draft.
  // Its strict results and retained-B proof are first-party compiled inputs.
  'projects/webflow/src/chatgpt-conversation-result-v0.3.js':'53fd0ca5ae064053fc00d34ce5771800289efcc4',
  'projects/webflow/trusted/chatgpt-result-adapter-v0.3.js':'21021f0c9427b6492a5ada0fd482a7ae840db8d8',
  'projects/webflow/trusted/chatgpt-b-prepare-stage.js':'d886e4eeda4f5901dce7efa96e23658916ddd920'
});
const chatGPTFilesTargets=Object.freeze({
  'chatgpt-files-service.js':['native-agent/transport.js'],
  'chatgpt-files-controller.js':['native-agent/transport.js'],
  'chatgpt-project-policy.js':['native-agent/transport.js'],
  'chatgpt-file-intent-page.js':['agents/chatgpt-fixed-bridge.js'],
  'chatgpt-files-settings-ui.js':['native-agent/settings.js'],
  'chatgpt-files-ui.js':['native-agent/settings.js'],
  'chatgpt-file-intent-gate.js':['native-agent/transport.js'],
  'chatgpt-files-config.js':['native-agent/transport.js','agents/chatgpt-fixed-bridge.js'],
  'chatgpt-files.html':['native-agent/settings.js'],
  'chatgpt-project-runtime-ui.js':['native-agent/settings.js'],
  'chatgpt-conversation-route.js':['sw.js','ui/tool-shell.js','agents/chatgpt-fixed-bridge.js','native-agent/settings.js'],
  'chatgpt-conversation-result.js':['sw.js','ui/tool-shell.js'],
  'chatgpt-result-adapter.js':['sw.js','ui/tool-shell.js'],
  'chatgpt-conversation-result-v0.3.js':['sw.js','ui/tool-shell.js'],
  'chatgpt-result-adapter-v0.3.js':['sw.js','ui/tool-shell.js'],
  'chatgpt-b-prepare-stage.js':['sw.js']
});
function reviewedCompiledChatGPTFiles(target,path,root){
  if(!Object.hasOwn(compiledChatGPTFilesInputs,path)||
    !chatGPTFilesTargets[path.split('/').at(-1)]?.includes(target))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted ChatGPT files source must not be a symlink: '+path);
  const bytes=readFileSync(file),hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledChatGPTFilesInputs[path])throw Error('Trusted ChatGPT files source changed; review and re-pin before fixed build: '+path);
  return hash;
}
function reviewedCompiledTimeReview(target,path,root){
  if(target!=='ui/sidebar-tool-host.js'||!Object.hasOwn(compiledTimeReviewInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted Time Review source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledTimeReviewInputs[path])
    throw Error('Trusted Time Review source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// Audited video code enters only these existing fixed build entries. Each
// source is byte-pinned; installed UI JSON can never replace SW/Content code.
const compiledVideoSpeedInputs=Object.freeze({
  'projects/video-speed-controller/trusted/policy.js':'45c5531da48e44cb8170d4e0766a834591db3903',
  'projects/video-speed-controller/trusted/host.js':'bd0024ed057e86fa4a0cc2309ed59f09ceacec65',
  'projects/video-speed-controller/trusted/admission.js':'f2b5b1977dbbac72fdaeb28d948169dc55043eca',
  'projects/video-speed-controller/trusted/page.js':'5ab8b5ad8c07c8eabb360807c40e336e3e5c840e',
  'projects/video-speed-controller/trusted/service.js':'6224c5cb254a1504cd7989db91beb4ce5f2cf3b8'
});
const videoSpeedTargets=Object.freeze({
  'ui/sidebar-tool-host.js':['policy.js','host.js','admission.js'],
  'sw.js':['policy.js','host.js','admission.js','service.js'],
  'agents/page-relay.js':['policy.js','page.js']
});
function reviewedCompiledVideoSpeed(target,path,root){
  if(!Object.hasOwn(compiledVideoSpeedInputs,path)||
    !videoSpeedTargets[target]?.includes(path.split('/').at(-1)))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted Video Speed source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledVideoSpeedInputs[path])
    throw Error('Trusted Video Speed source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// R0.3 Video SVIP: exactly three first-party, immutable source blobs may
// enter ONLY the existing Side Panel Host; never the SW, sandbox or Page Relay.
// Runtime admission independently checks the installed package and revoke epoch.
const compiledVideoSVIPInputs=Object.freeze({
  'projects/video-svip/trusted/policy.js':'d4e15a9ef998a4d2e0c28fdf63accfdd0b081484',
  'projects/video-svip/trusted/host.js':'0941c67cf6d00504c678419664d55cc801bd4c0f',
  'projects/video-svip/trusted/admission.js':'6f28e8a0892dc2057c1110827c5da093c7d618e5'
});
function reviewedCompiledVideoSVIP(target,path,root){
  if(target!=='ui/sidebar-tool-host.js'||!Object.hasOwn(compiledVideoSVIPInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted Video SVIP source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledVideoSVIPInputs[path])
    throw Error('Trusted Video SVIP source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// R0.3 Video Downloader: eight exact reviewed inputs enter ONLY the existing
// Side Panel Host. remux.js is pure H.264/AAC packaging, including explicit
// source HE-AAC configuration and finite sample-derived durations. The fixed
// mux.js 7.1.1 subset is SRI-verified, Apache-2.0, network/eval-free, reproducible
// from its per-input SHA receipt. No wildcard vendor admission, new executable
// target, privilege, remote dependency or dynamic package-code interpretation.
// Existing document/source/installation checks fence every native save. R0.3.1
// keeps old manifest records only for a blob video in the same bounded snapshot;
// no observers, persistent URL collection, or new executable target is admitted.
// R0.4.1 persists the two-value output preference and routes each user click;
// packaging still runs only on a supported, unencrypted and authorized stream.
// R1 binds batch detection to a verified owned Document and sanitizes the
// optional filename before the existing single native save. Page metadata
// requires the separate tabs grant; the matching basename is returned only
// when the download requested a filename.
const compiledVideoDownloaderInputs=Object.freeze({
  'projects/video-downloader/trusted/policy.js':'f8f6f18a2d0da199700840d692e29261acf447a4',
  'projects/video-downloader/trusted/hls.js':'980f23c974f2bb4399b0e5d93a2d0e838001e8fd',
  'projects/video-downloader/trusted/stream.js':'34028218c53517e472d036dba86ef6a2341f15c5',
  'projects/video-downloader/trusted/discovery.js':'c1f32f90cb1ed33633f67448dfa51a051ea20d45',
  'projects/video-downloader/trusted/host.js':'175ec289658a4d43b4855761c7d66f87fbf0feb7',
  'projects/video-downloader/trusted/admission.js':'9ff692570de52587d910adb3e8c526188f01b276',
  'projects/video-downloader/trusted/remux.js':'5fd2096bff70f909cd3be0406d214ff736c708a6',
  'projects/video-downloader/trusted/vendor/mux-transmuxer.js':'4c49d31aa7936c774f3c2d73e1bd2aa283dce7ae'
});
function reviewedCompiledVideoDownloader(target,path,root){
  if(target!=='ui/sidebar-tool-host.js'||!Object.hasOwn(compiledVideoDownloaderInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted Video Downloader source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledVideoDownloaderInputs[path])
    throw Error('Trusted Video Downloader source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// This is a deliberately fixed, build-reviewed extension source allowance, NOT
// permission for arbitrary examples/ JS. All AdBlock privileged/business
// inputs are exact file-blob pinned; the bundle still has a fixed entry point,
// a single output and independently enforced release/package identity.
const compiledAdblockInputs=Object.freeze({
  'projects/adblock/trusted/dnr-session.js':'709f0c825e5f3ce20a2c4a7bd15fcaf6c121e2f9',
  'projects/adblock/trusted/service.js':'531bc7a524417195ac10c0a9e824ba8b0c517e48',
  'projects/adblock/trusted/policy.js':'1ba80150d930f51130ceb7806371f7542f35871b',
  'projects/adblock/trusted/rules.js':'67157ab53e9711a51940a8df60ac56e144e26750',
  'projects/adblock/trusted/lifecycle.js':'50143f14fa3a1e9434f5c79bd2df37db83c245bb',
  'projects/adblock/trusted/tool-host.js':'e5e9962a63bb929560aab4701107dc9e275358a2',
  'projects/adblock/trusted/host-controls.js':'79dbe97eaf1eb61315e634384d922079f2d4b136',
  'projects/adblock/rules/domains.js':'b6b2ad8bb2085018f355f046d9b2a787601039bd',
  'projects/adblock/trusted/cosmetic.js':'c20172d8eab1e946539761b327e226ab6e6fb581',
  'projects/adblock/trusted/iyf-main.js':'7132b1eb75cd5e597d24cf744ae4ee886f54a7b5',
  'projects/adblock/trusted/iyf-page.js':'4467b6d19d3da6236ccc2561b7e39b9a087275ef',
  'projects/adblock/trusted/page.js':'1bf685f733e9b92d79c990ff3389f028e79ac2d6',
  'projects/adblock/trusted/picker.js':'dd92c939a12a72be2239634bddf8fd878ca153dc',
  'projects/adblock/trusted/cosmetic-policy.js':'65804d9e8455fb9521f789744e4b3d276876b455'
});
const preapprovedFixedTargets=new Set(['sw.js',...Object.values(FIXED_OUTPUTS)]);
function reviewedCompiledAdblock(target,path,root){
  if(!preapprovedFixedTargets.has(target)||!Object.hasOwn(compiledAdblockInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted AdBlock source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledAdblockInputs[path])
    throw Error('Trusted AdBlock source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// R5.10 review of cdfe6e3d6 and its uninstall-race repair: the approved account
// flow uses trusted Foundation storage and preserves legacy encrypted bytes.
// Fixed SW imports the service, vault and pure root-fragment URL parser, keeping
// official package/hash/epoch, trusted Sender, site/Cookie permission and exact
// Document/Store/Partition checks; b57da4f also fences DIFFERENT automatic
// intents while a tab's native write outcome is unresolved. Full requests and
// cleanup now share the existing queue so an old capture cannot revive deleted
// accounts. No installed package code or new permission is admitted.
// Only the pure RPC/storage-key contract reaches the enumerated shared
// installer/Host closures for account messages and verified uninstall cleanup.
// 2026-10-29: reviewed exact metadata-only account creation and first
// association changes. Create still checks installed identity, live Document,
// Vault revision and readback; Cookie effects retain exact site permission,
// Store/Partition, user gesture and account version checks. Empty accounts
// never enter the automatic-switch whitelist. No new source or privilege.
// 2026-10-31: independently reviewed service configuration/association metadata
// in the existing Foundation store. The fixed service consumer uses only the
// original Native subprotocol; no Cookie transfer or sandbox Native authority.
// Its exact reviewed bytes may enter only the fixed SW closure.
// Display composition now consumes redacted facts only in the existing fixed
// Sidebar Host. Its UI-only blob is explicitly rejected in the SW and all
// other entries; no tool package or arbitrary trusted/ file gains admission.
// 2026-11-08 owner migration: only parent-depth imports changed to resolve
// the same src modules. Exact blob pins and fixed-target restrictions remain.
const compiledCookieAccountInputs=Object.freeze({
  // S3 fixed Relay session transport: exact HTTPS paths, explicit fingerprints,
  // nonexportable device identities and authenticated encrypted snapshots.
  // The shared contract remains pure; session helpers may enter only the SW.
  'projects/cookie-editor/trusted/account-contract.js':'081311cdc99d828e631efd2a5be1bcc20c461246',
  // Reviewed shared-domain restore and post-save proof: full snapshot, final
  // scope/Host fence, redacted URL; proof failure preserves the saved receipt.
  // Verified same-site manual recovery settles only the unchanged tab fence;
  // its old URL remains blocked. Reopened shares use exact-owner local receipts.
  // 2026-11-02 exact-source review: corrupt-vault inspection/revocation keeps
  // accounts unverified and preserves commit, ownership and unknown fences.
  // 2026-11-04 independently reviewed: installation and Cookie consent no
  // longer depend on current release matching; fixed SW source stays pinned.
  // 2026-11-05 independently reviewed: canonicalize validated Partition keys
  // and restore legal expired identities as verified absence only after full
  // scope validation; exact authority and unknown-effect fences remain.
  'projects/cookie-editor/trusted/account-service.js':'2fa963b57e188471702bf83e55d3e859ccc7dcdc',
  // Only a private preflight-unsent receipt can re-arm an unclaimed invite;
  // dispatched requests and lost replies retain the durable unknown fence.
  // Reuse the exact independently reviewed upgrade-order DTO source; pending
  // invitations remain separated from complete metadata and cannot re-dispatch.
  'projects/cookie-editor/trusted/account-share.js':'cd29280b08bddac083ad14a678666f11603596dd',
  // Full saved-Cookie scope is checked before and after encryption and again
  // before POST; durable unknown fences never replay a consumed request.
  'projects/cookie-editor/trusted/account-session-share.js':'b211f3558ad2109817653277b384b07ab64ff27b',
  'projects/cookie-editor/trusted/account-session-crypto.js':'63801908ace414341a84f424245e8cd7ae6f0506',
  'projects/cookie-editor/trusted/service-connections.js':'fcba7f4eae2d3dcc43a066eedc0f0b6f7d284bd9',
  'projects/cookie-editor/trusted/service-session.js':'ad06ade11c2a3bca095e4b698f64e7f57a8b1835',
  'projects/cookie-editor/trusted/service-view.js':'437172f359d0f9008fb81d932cce4ee179856515',
  // Compare/readback stays within Foundation; old ciphertext remains read-only.
  'projects/cookie-editor/trusted/account-vault.js':'72caa6d4668ad1d7c16cd64e89b1bac559e36b09',
  'projects/cookie-editor/app/domain/account-switch-url.js':'3e5bb3fb3bf6d1d8e74d4a2b1841107d1166d2bd'
});
const cookieAccountContractTargets=new Set([
  'sw.js','ui/tool-shell.js','ui/stay-focus-controls.js',
  'ui/sidebar-tool-host.js','marketplace/market-host.js',
  'knowledge/knowledge-host.js','platform/context-menus.js','sidebar-tools/preinstall-intent.js'
]);
const compiledCookiePageImportInputs=Object.freeze({
  'projects/cookie-editor/trusted/page-import-feedback.js':{
    hash:'ba93217cb0942befa1f7e6815a14e56761ac9bd2',
    targets:['agents/page-relay.js','sw.js','ui/tool-shell.js','ui/sidebar-tool-host.js','ui/trusted-cookie-ui.js','platform/context-menus.js']
  },
  'projects/cookie-editor/trusted/page-import-relay.js':{
    hash:'342bed64c77065deeed4b636f91df81025b66153',
    targets:['agents/page-relay.js','sw.js','ui/tool-shell.js','ui/sidebar-tool-host.js','ui/trusted-cookie-ui.js','platform/context-menus.js']
  },
  'projects/cookie-editor/trusted/page-import-policy.js':{
    hash:'170db4ce9c8171b5bbf2c429b8d3b06c93feeeb4',targets:['platform/context-menus.js']
  },
  'projects/cookie-editor/trusted/page-import-plan.js':{
    hash:'80bd0b056152e4d79d677ee545f25d925dd5c434',targets:['ui/trusted-cookie-ui.js','platform/context-menus.js']
  },
  'projects/cookie-editor/app/domain/cookie-model.js':{
    hash:'c89b717e57138eb06924448f3f1c60f31d4a05e8',targets:['ui/trusted-cookie-ui.js','platform/context-menus.js']
  }
});
function reviewedCompiledCookiePageImport(target,path,root){
  const input=compiledCookiePageImportInputs[path];
  if(!input?.targets.includes(target))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Cookie webpage import source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==input.hash)throw Error('Cookie webpage import source changed; review and re-pin: '+path);
  return hash;
}
function reviewedCompiledCookieAccounts(target,path,root){
  if(!Object.hasOwn(compiledCookieAccountInputs,path))return null;
  if(path==='projects/cookie-editor/trusted/account-contract.js'
    ?!cookieAccountContractTargets.has(target):
    path==='projects/cookie-editor/trusted/service-view.js'
      ?target!=='ui/sidebar-tool-host.js':target!=='sw.js')return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted Cookie account source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledCookieAccountInputs[path])
    throw Error('Trusted Cookie account source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// R1.8 source review: Service now checks local cancellation before SDK writes
// and preserves writeIssued evidence; App enforces trusted authorization,
// prevents async AI reveals from hijacking newer user navigation, and shows a
// readback-only locate action. CSS adds only that locate notice. Exact Git
// blob locks stay fail-closed; any subsequent change requires re-review.
// R3.2 follow-up: reviewed style.css 17f3420 wraps the existing narrow
// coarse-pointer toolbar actions while preserving 44px targets; CSS only.
// R2.2 title review: App reuses the existing editor navigation label for its
// accessible region name; no package, capability, write or admission changes.
// The Bookmark Manager trusted React pilot compiles exactly five
// reviewed first-party files into the EXISTING ui/tool-shell.js. They are
// author-controlled static imports, not installed or user-supplied package
// code. Every Git blob is pinned to fail closed on source drift, and no other
// output or examples module is permitted. Runtime official-release/epoch
// admission and the dynamic opaque iframe boundary remain independent.
const compiledBookmarkReactInputs=Object.freeze({
  'projects/bookmark-manager/src/model.js':'34cc7a737869ca502b4bcbbb47d2437d1b6b2bd5',
  'projects/bookmark-manager/src/service.js':'d072ace5379d0d4c8f8cda8d8d172cb60122576e',
  'projects/bookmark-manager/src/react/App.jsx':'f8b520988cb3ceed9e0c8739f63ccdeba3d496b5',
  'projects/bookmark-manager/src/react/navigation.js':'7fc81215374c240e6eaae7e9e802872d94d5a53d',
  'projects/bookmark-manager/src/react/style.css':'17f342059b2ab8ed4e12529bf547c9646522097b'
});
function reviewedCompiledBookmarkReact(target,path,root){
  if(target!=='ui/tool-shell.js'||!Object.hasOwn(compiledBookmarkReactInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted Bookmark React source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledBookmarkReactInputs[path])
    throw Error('Trusted Bookmark React source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// Reviewed fixed Knowledge workspace dependency chain. Only the existing
// tool-shell may compile these exact repository bytes; package/installed files
// and other fixed outputs gain no admission. Runtime official-package,
// installation epoch, consent and exact local-document checks remain separate.
// R1.5 review: adapter generations fence retired async document callbacks;
// pre-dispatch errors become visible without replaying unknown sends.
// R3.2 review: the pure bounded intent planner narrows retrieval source IDs;
// the existing reviewed Host handles disclosure, consent and receipt recovery.
// No new privileged output, dynamic module or package-code admission.
// 2026-10-28 reviewed the exact local-test-adapter.js Git blob delta:
// stricter URL scope (reject query/hash) and unique reply receipt verification;
// no new Chrome privileges, origins, target worlds or automatic resend paths.
// Preserve per-file closed hash admission; never wildcard this allowlist.
// 2026-11-03 AI architecture review: ai-request.js now owns its existing
// approval closure and supplies an explicit shared-conversation policy.
// Exact localhost/document/ETag/generation, permission rechecks and revocation
// remain enforced; no new output, origin, sandbox capability or replay path.
const compiledKnowledgeInputs=Object.freeze({
  'projects/ai-knowledge-answers/src/model.js':'752b91ea8d98f7da10e9d8902e3629bef69df58c',
  // Recovery validates only the authored FAQ library in the existing tool shell.
  'projects/ai-knowledge-answers/trusted/recovery-data.js':'169d0684b63f7d0ece42c172d6dea0333c457cb4',
  'projects/ai-knowledge-answers/trusted/host.js':'02bdd31fdcb2292196c849bd0a4c13e9bde78c0c',
  'projects/ai-knowledge-answers/trusted/ai-request.js':'d74df23166adc1ee10952db847cbd1202bdeb3ae',
  'projects/ai-knowledge-answers/trusted/local-test-runtime.js':'2605e9d4825f3d95140a1eaccc73c1cc62ee6cda',
  'projects/ai-knowledge-answers/trusted/local-test-adapter.js':'25c43a64db60933c61f16a569afbfd376a5f8ac5',
  'projects/ai-knowledge-answers/trusted/Workspace.jsx':'ccb99469d9226c021f7356f1872caa63453474ae',
  'projects/ai-knowledge-answers/trusted/workspace.css':'72f369bb4bdd2e8064c17c4e084f01f1c4d6a5c4',
  'projects/ai-knowledge-answers/trusted/multi-intent.js':'82d4b49d194783e04844e36df78d757955e31378'
});
function reviewedCompiledKnowledge(target,path,root){
  if(target!=='ui/tool-shell.js'||!Object.hasOwn(compiledKnowledgeInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted Knowledge source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledKnowledgeInputs[path])
    throw Error('Trusted Knowledge source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// The same reviewed CSS source now travels in the existing fixed stylesheet.
// Compile comments/whitespace only; do not change selectors or scan exceptions.
export function trustedBookmarkStyle(root=process.cwd()){
  const path='projects/bookmark-manager/src/react/style.css';
  reviewedCompiledBookmarkReact('ui/tool-shell.js',path,root);
  return transformSync(readFileSync(resolve(root,path),'utf8'),{
    loader:'css',minifyWhitespace:true,legalComments:'none'
  }).code;
}

export function trustedToolShellStyle(root=process.cwd()){
  return readFileSync(resolve(root,'src/ui/tool-shell.css'),'utf8')+'\n'+trustedBookmarkStyle(root);
}

// Prompt Shortcuts is a reviewed fixed, site-specific content adapter.
// The Classic model is exactly the same audited resource declared in the
// independent tool package; only these reviewed immutable blobs may enter
// the pre-existing fixed Host/relay bundles. This is NOT a wildcard exception.
// 2026-10-22 R1.8 exact-source review: model.js narrows DeepSeek to
// #root and Perplexity to stable test-ID selectors. page.js preserves
// existing origin, instance and permission gates; omits locale-based picker
// selectors; accepts the exact ChatGPT footer mobile textarea; shows one
// launcher and expanded, bounded image/text tray on fresh render and navigation.
// R1.9.6 reviewed delta: preserve explicit manual collapse through SPA/storage, resize failed images,
// clamp tooltip to viewport; no added origins, Host calls, permissions or injections.
// R1.9.5 reviewed delta: initial/reset expansion and no post-insertion auto-collapse;
// site/instance/permission gates, IME/no-autosend and source imports are unchanged.
// No dynamic imports, privileged outputs, origins or installer rights added.
// R2.15 static source-diff review (2026-10-24): schema-1 optional scroll-navigation
// defaults/validation; ChatGPT/DeepSeek/Gemini scoped scrolling and a floating
// top affordance; per-owner jump sessions. Site-grant, activation and storage
// epoch guards are retained. No automatic message submission, new Host calls,
// new origins, output targets or extension permission grants. This precise blob
// approval does NOT assert Chromium/Native success or official package parity.
// R2.17 reviewed UI-only delta: remove injected OD expand/collapse and
// transcript top/bottom rail controls. The independently authorized region
// navigation and lower-right floating control are preserved. No additional
// origin, privilege, action, storage scope, or executable entry point.
// R2.16 reviewed geometry-only delta: increase the bounded vertical rail
// scrollport from the stale 248px cap to 400px or the actual dynamic viewport,
// and center using its painted height. No added permission, origin, action,
// Host call, input write, storage access, or dynamic module.
const compiledPromptShortcutInputs=Object.freeze({
  // Reviewed Claude built-in site rule and dual-main / sidebar-safe composer hint.
  // Prompt/image handling, current settings and quotas remain unchanged.
  'projects/prompt-shortcuts/trusted/model.js':'b2c3f12e1bd70d02d480d267c356f5daee3cc047',
  'projects/prompt-shortcuts/trusted/policy.js':'6a837d85880378262b21b8e51bb18d81e52d0a90',
  // OD entry restored from ed7ceb65; first built-in rail button only, using already pinned SW gesture bridge.
  // Claude anchors to the active conversation main/column clear of its collapsible aside and fieldset composer.
  // Gemini keeps the fixed vertical rail clear of the native composer and Send Queue.
  // The rail uses its existing composer layout when an inline reply map overlaps its gutter.
  // DeepSeek targets its named composer and anchors to the chat column instead of the app root.
  'projects/prompt-shortcuts/trusted/page.js':'57468ec384062b263bec4917ff49fd96870d1b4e',
  'projects/prompt-shortcuts/trusted/asset-contract.js':'86e95bff786e52efb9089f97126542430f39a716',
  'projects/prompt-shortcuts/trusted/asset-host.js':'8de12e8e40c083392a58e07a5cc4a45eab79c56f',
  // The first-party OD gesture bridge is fixed SW code, never an installed package.
  'projects/prompt-shortcuts/trusted/rail-open.js':'e7a606d835e8d785f61b5e3b4eb9a97c46111e35'
});
const promptFixedTargets=new Set(['agents/page-relay.js','ui/sidebar-tool-host.js']);
// The original installer in the fixed tool shell consumes only this
// byte-pinned, effect-free asset identity contract for owner-scoped
// uninstall cleanup, never the asset Host or packaged tool UI.
const promptAssetContractTargets=new Set([...promptFixedTargets,'ui/tool-shell.js']);
const promptRailTargets=new Set(['sw.js','agents/page-relay.js']);
function reviewedCompiledPromptShortcuts(target,path,root){
  const targets=path==='projects/prompt-shortcuts/trusted/asset-contract.js'?promptAssetContractTargets:
    path==='projects/prompt-shortcuts/trusted/rail-open.js'?promptRailTargets:promptFixedTargets;
  if(!targets.has(target)||!Object.hasOwn(compiledPromptShortcutInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted Prompt Shortcuts source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledPromptShortcutInputs[path])
    throw Error('Trusted Prompt Shortcuts source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// Stay Focus R2: exactly audited application-owned trusted source blobs may
// enter the existing fixed Chrome Host outputs. Moving the business source out
// of src/ must not turn examples/ into an executable-code wildcard.
// These blob pins intentionally require review when privileged code changes.
const compiledStayFocusInputs=Object.freeze({
  // R6.10: reviewed b8c0596e4; only two shared presentation class names changed.
  'projects/stay-focus/trusted/react-controls.tsx':'0c14d175188a33532004be0869fd6b237f9f6fb7',
  'projects/stay-focus/trusted/blocked.js':'2c2147226ccd3d31eaa0b605a15ec6846ce0f451',
  'projects/stay-focus/trusted/catalog.js':'0b46b62e097cc84fa29fd942c7d1480a9f44d0f8',
  'projects/stay-focus/trusted/host-controls.js':'65346648494b88fbf434a5a951769edba445c32e',
  'projects/stay-focus/trusted/lifecycle.js':'77afc647cf1345462751964d7c74c2ee8b0fbce2',
  'projects/stay-focus/trusted/model.js':'9f92ff1df68e9570cbf1e83c247efedce1f9ae8b',
  'projects/stay-focus/trusted/page-notice.js':'a2cf3feda9902cfe0bb64187f11119ff0f2a2b20',
  'projects/stay-focus/trusted/policy.js':'a62b4ec56ac2754f32f31a016f7cc35b14b1c86d',
  'projects/stay-focus/trusted/rule-host.js':'b6aa04a83ca05d2c11bdee6dd65bca78b9b26841',
  'projects/stay-focus/trusted/rule-ownership.js':'7c063535097df818cca43d76cc5fc77b3987047e',
  'projects/stay-focus/trusted/service.js':'2e387c7bfdca4add8093489368777b4a651d0c01',
  'projects/stay-focus/trusted/tool-host.js':'58962523b7c74a49cf51059233a0d43dea7a9685'
});
// The shared lifecycle module is statically linked by other approved hosts
// (including knowledge-host). Reuse AdBlock's exact fixed-output registry:
// only pinned reviewed blobs, never arbitrary example/user modules.
const stayFocusFixedTargets=preapprovedFixedTargets;
function reviewedCompiledStayFocus(target,path,root){
  if(!stayFocusFixedTargets.has(target)||!Object.hasOwn(compiledStayFocusInputs,path))return null;
  // App-owned presentation is fixed Side Panel code, never a SW or sandbox input.
  if(path.endsWith('/react-controls.tsx')&&target!=='ui/tool-shell.js')return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)
    throw Error('Trusted Stay Focus source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledStayFocusInputs[path])
    throw Error('Trusted Stay Focus source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// R1.3: The official first-party AI Access and Time Review applications own
// trusted business modules under examples/, while their privileged handlers
// still compile into the pre-existing fixed Browser entries. Only these exact
// reviewed Git blobs may be included; installed/user JSON, unsigned updates,
// symlinks and arbitrary examples/ files remain explicitly prohibited.
// Updating application source requires a new source review and pin revision.
// 2026-11-08 owner migration: only parent-depth imports changed to resolve
// the same src modules. Exact blob pins and fixed-target restrictions remain.
const compiledAppOwnedBackgroundInputs=Object.freeze({
  'projects/ai-vip-share/trusted/react-controls.tsx':'7f951bcaf8bc18450d03e450258a8024c3e71906',
  'projects/ai-vip-share/trusted/host-controls.js':'d00a67b654d109ac854fbd0691f263daabf6f607',
  'projects/ai-vip-share/trusted/lifecycle.js':'123cb38a78e6176c5c1e7324e2ea457f15d2ee5d',
  'projects/ai-vip-share/trusted/policy.js':'949ae514645f5691244f185b07e835e7e132cb5d',
  'projects/ai-vip-share/trusted/provider-config.js':'d09c57ef4bbc96f406bb2092feb9ff9b2465cf43',
  'projects/ai-vip-share/trusted/service.js':'ee52d2fdc964ea7be80cee76b8e3f0e739695756',
  'projects/ai-vip-share/trusted/tool-host.js':'727b570d17d55a226fa876cb58547067cb9b95aa',
  'projects/time-review/trusted/host-controls.js':'133a2117ff96224bc66ad77ec6d5fba3894a7b85',
  'projects/time-review/trusted/model.js':'ef7cb2281334b7161c39f68a768992e3527b9d5c',
  'projects/time-review/trusted/policy.js':'d5127624c129bd29533f37e24eedab3216f396db',
  'projects/time-review/trusted/service.js':'87e438ee574bc4180123b1dec2cd4cf6be369f50',
  'projects/time-review/trusted/sync-outbox.js':'d00c7d7c4d3507b6fda21347a4c87d900979e3a2',
  'projects/time-review/trusted/sync-transport.js':'b09f943f2b176b2da2162df1174cd0758f593c56',
  'projects/time-review/trusted/trusted-admission.js':'f8e864ff653181634d377f807b76d3dd18613653',
  'projects/time-review/trusted/trusted-native-ui.js':'d9aae298be73fac262490cd943c531414bf8d3d4'
});
function reviewedCompiledAppOwnedBackground(target,path,root){
  // App-owned privileged services are not sandbox, third-party library or
  // dynamically installed script inputs. A reviewed blob is necessary but
  // must never expand an untrusted execution world's output admission.
  // Keep the audited fixed Host targets; block the two extensible worlds.
  if(!preapprovedFixedTargets.has(target)||
     target.startsWith('scripting/')||target.startsWith('libs/')||
     !Object.hasOwn(compiledAppOwnedBackgroundInputs,path))return null;
  if(path.endsWith('/react-controls.tsx')&&target!=='ui/tool-shell.js')return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted app-owned source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledAppOwnedBackgroundInputs[path])
    throw Error('Trusted app-owned source changed; review and re-pin before fixed build: '+path+
      ' (pinned='+compiledAppOwnedBackgroundInputs[path]+' actual='+hash+')');
  return hash;
}

// Settings UI and locale data are statically imported, reviewed first-party
// sources. Moving them to their business owner never permits installed Page or
// sandbox code to replace them, or admits these UI files into the SW/relay.
// Scroll review: bounded structural observation and same-lease continuation;
// original installed identity, exact-document save, CAS/readback and cancellation remain authoritative.
// Reviewed 2026-11-12: AI Scroll R4.2 only adds explicit turn-paging/count
// settings, availability-gated React toggles and four-locale labels. The count
// remains opt-in; no new import, network authority or privileged output target.
// 2026-11-13 dev unblock review: associated toggle labels, explanatory locale
// strings and visible settings feedback only; trusted gesture checks retained.
// 2026-11-13 recovery UI review: existing cleanup presentation moves into
// runtime diagnostics, with four-locale labels; no new authority or output target.
// 2026-11-22 review: old webpage cleanup moved to the development Debug tab.
// The scroll view keeps its original registration, permissions and actions.
// 2026-11-23 review: four locale tables describe Gemini long-reply navigation;
// the existing About panel renders in Scroll settings without a new authority.
// 2026-11-24 review: Scroll Usage uses the shared disclosure and stays collapsed by default.
// 2026-11-24 locale review: automatic-run status and read-only retry labels in
// the four existing locale tables only; no imports, authority or behavior changed.
// 2026-11-24 controls review: present those states and retain focus across the
// existing read-only retry callback; trusted input, write guards and shell-only admission remain.
// 2026-11-25 review: add localized reply pin settings for compatible installs.
// The setting uses the existing trusted gesture and configuration write path.
const compiledExtensionSettingsInputs=Object.freeze({
  'projects/ai-scroll-navigation/trusted/ai-configuration.js':'c97137a3a871fb6c19fd3594fc627fafd67d03f8',
  'projects/ai-scroll-navigation/trusted/ai-controls.tsx':'ba7e94499c399aba685b7c80cf004bb56e2888f0',
  'projects/ai-scroll-navigation/trusted/react-controls.tsx':'0414340695efd785e9d1626bf33a4bc64793a113',
  'projects/ai-scroll-navigation/trusted/host-localization.js':'ccbb1d3f058d852b81a2a55fc64fdaa315062e05',
  'projects/time-review/trusted/react-controls.tsx':'2a9155f4a6c56969d1aebcd7420405b84fd4eaf4',
  'projects/time-review/trusted/localization.js':'7478e9c91f33317c8e1fe08f33d2e49c47b47818',
  'projects/prompt-shortcuts/trusted/host-localization.js':'8a83cf4b2fff65af0ff12656d3f4aeafe62111d4'
});
export function reviewedCompiledExtensionSettings(target,path,root){
  if(!Object.hasOwn(compiledExtensionSettingsInputs,path))return null;
  // The standalone ToolHost statically uses these two inert locale tables via
  // sidebar-tools.js. UI components and business policies remain shell-only.
  const hostLocale=target==='ui/sidebar-tool-host.js'&&[
    'projects/prompt-shortcuts/trusted/host-localization.js',
    'projects/time-review/trusted/localization.js'
  ].includes(path);
  if(target!=='ui/tool-shell.js'&&!hostLocale)return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted extension settings source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledExtensionSettingsInputs[path])
    throw Error('Trusted extension settings source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// One immutable Markdown domain converter is shared by Clipper and Knowledge
// Inbox. Its byte-reviewed source may enter only the existing Page Relay.
// R1.8 source review: the shared converter only corrects nested-list
// Markdown indentation; URL filtering and secret redaction are unchanged.
const sharedMarkdownInputs=Object.freeze({
  // 2026-11-14 review: legacy 150,000-byte default is unchanged; the region
  // caller opts into a bounded 160,000-byte budget, including the final newline.
  // Markdown grammar, node budget and URL filtering remain identical.
  'examples/shared/markdown/convert.js':'010670edda18cf9321acd3f51372d5180692acf6',
  'examples/shared/markdown/selection.js':'747d1afe2cee9a745552a3a7ceb699d1af83b35b'
});
function reviewedCompiledSharedMarkdown(target,path,root){
  if(!Object.hasOwn(sharedMarkdownInputs,path)||target!=='agents/page-relay.js')return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Shared Markdown source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==sharedMarkdownInputs[path])throw Error('Shared Markdown source changed; review and re-pin: '+path);
  return hash;
}
// Only byte-reviewed first-party Clipper page/policy sources enter fixed
// Chrome Host/Relay targets; installed/user sources are not authorized.
const compiledWebClipperInputs=Object.freeze({
  // Reviewed region selection/cancellation through the existing page.clip
  // permission, exact document/install epoch and post-extraction grant checks.
  // The one-shot picker and page adapter enter only the existing Page Relay.
  // 2026-11-14: cancel before SPA/background-tab reads; keyboard confirms the
  // highlighted range. Page adapter uses the existing 160,000-byte note limit.
  // Read-only readiness retains sender/URL/grant/install-epoch checks; the
  // Host prepares only the existing fixed ISOLATED relay in that exact document.
  // R1.3.2: one-shot Page picks can continue only from the last authorized append.
  // On-demand ChatGPT snapshots stay inside the authorized Page Relay.
  'projects/web-markdown-clipper/trusted/page.js':'6d171f57cf4da0357940efa9760cbe5c5cb7e548',
  'projects/web-markdown-clipper/trusted/conversation.js':'4ef5816c87bec8ccb6c3c2ed9c68d3ba0e649c14',
  'projects/web-markdown-clipper/trusted/page-connection.js':'1ca443c6ece3520e18896cfbd3cdc0618a4e4ad5',
  'projects/web-markdown-clipper/trusted/region-picker.js':'09173dc518cd4f11e1c9c31c70e1b7bf8e2e9440',
  'projects/web-markdown-clipper/trusted/policy.js':'89ac9770003115e0e3f6fa3664182993ab9daabb',
  'projects/web-markdown-clipper/trusted/notes-store.js':'731661dc8aa94d8f66f07788c8c6b28aeaab8b0c'
});
function reviewedCompiledWebClipper(target,path,root){
  // Notes storage is the reviewed first-party Clipper-only service imported by
  // the original Sidebar Tools host; it is never a dynamic app privilege.
  const permitted=(path.endsWith('/notes-store.js')||path.endsWith('/page-connection.js'))?target==='ui/sidebar-tool-host.js':
    path.endsWith('/policy.js')?(preapprovedFixedTargets.has(target)&&
      !target.startsWith('scripting/')&&!target.startsWith('libs/')):
      target==='agents/page-relay.js';
  if(!Object.hasOwn(compiledWebClipperInputs,path)||!permitted)return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted Web Clipper source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledWebClipperInputs[path])
    throw Error('Trusted Web Clipper source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// 2026-10-24 analytics attribution review: the Reading TOC visible-heading
// success receipt now returns the authorization-checked installation epoch,
// forwarded only to the existing content-free analytics Host. That Host
// independently verifies exact official install, epoch, grant and document.
// No new output owner, permission, site or untrusted code admission.
// 2026-10-26 prelaunch review: heading access retains installed-reader
// compatibility; the existing installer reserves the official ID and rejects
// local/forged imports. Package translations still require exact release
// identity. Duplicate owners, user stops and Chrome access checks remain.
// Reading TOC has one trusted business source. All these exact Git blobs
// compile into EXISTING reviewed fixed outputs, never arbitrary JS, remote
// packages or another privileged Host. Page algorithms/renderers are limited
// to Page Relay; the policy and generated locale are fixed-host shared.
// 2026-10-30 relocation review: four parent-depth import corrections resolve
// to the same existing src modules after examples/ -> projects/. Business logic,
// target ownership, permissions and fail-closed source/symlink guards are unchanged.
// 2026-11-08 ChatGPT index review: omit observed labeled tabular DIL metrics
// before the quota/tree, never headings by alphabet. Limit ChatGPT dispatch
// to its exact hosts; preserve DOM identity and existing content boundaries.
const compiledReadingTocInputs=Object.freeze({
  // Legacy metadata/admission only. Webpage algorithms and view styles are
  // delivered by the reviewed application Page module, never fixed bundles.
  'projects/reading-toc/trusted/policy.js':'80fc351e9afc0cd94eedbc93c014cc4098f8b0b7',
  // 2026-11-21: generated catalog adds only the activation guidance in zh-CN, en and ja.
  'projects/reading-toc/trusted/locales.generated.js':'f3be76bb1a1c3232939a541b6743c229a6bf9549'
});
function reviewedCompiledReadingToc(target,path,root){
  if(!Object.hasOwn(compiledReadingTocInputs,path))return null;
  // Existing-tabs repair is a reviewed App-specific adapter within the existing
  // fixed preinstall worker; it cannot run from sandbox or user package bytes.
  const approved=path.endsWith('/existing-tabs.js')
    ? target==='sidebar-tools/preinstall-intent.js'
    : path.endsWith('/policy.js')||path.endsWith('/locales.generated.js')
      ? preapprovedFixedTargets.has(target)&&!target.startsWith('scripting/')&&!target.startsWith('libs/')
      : target==='agents/page-relay.js';
  if(!approved)return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted Reading TOC source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledReadingTocInputs[path])
    throw Error('Trusted Reading TOC source changed; review and re-pin before fixed build: '+path);
  return hash;
}

// R6.10 review of b8c0596e4: existing trusted Host styles moved out of the
// shared stylesheet. These exact presentation-only blobs enter only the
// existing React root; this grants no installed package/source admission.
const compiledHostStyleInputs=Object.freeze({
  'projects/time-review/trusted/host.css':'fe6b0d09a19dc210cf61ce45a74ec5ddb7a183a6',
  'projects/bookmark-manager/trusted/host.css':'5bbe841558c86389994defd93f6077aa928a9cf9',
  'projects/cookie-editor/trusted/host.css':'b3d57a5df9a1f6089a3dfe97017ecdf73ea05a1f',
  'projects/ai-vip-share/trusted/host.css':'634786710c463671b9c24c424725bf6c7ff4ec8e',
  'projects/prompt-shortcuts/trusted/host.css':'aa08e38ebd56e34c49c1c07be5a1b6727426865b',
  'projects/reading-toc/trusted/host.css':'93db2443725c8fac84dd94585d08d933766c2040',
  'projects/webflow/trusted/host.css':'2510eada7cfde9cd6900144a2212d2da59b44235'
});
function reviewedCompiledHostStyle(target,path,root){
  if(target!=='ui/tool-shell.js'||!Object.hasOwn(compiledHostStyleInputs,path))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted Host style must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledHostStyleInputs[path])
    throw Error('Trusted Host style changed; review and re-pin before fixed build: '+path);
  return hash;
}

const npmOwners=new Map(Object.values(BUILTIN_CATALOG.libraries).filter(row=>row.origin==='npm')
  .map(row=>[row.npm,row.output]));
// Only reviewed static AI Proxy inputs enter the existing trusted React shell.
// The admission module also serves the original Tool Host. Installed package
// bytes remain opaque; source drift requires a separate reviewed lock update.
const compiledAIProxyInputs=Object.freeze(JSON.parse(readFileSync(
  new URL('../projects/ai-proxy/trusted/source-lock.json',import.meta.url),'utf8')));
export const TRUSTED_AI_PROXY_STYLE='ui/ai-proxy.css';
export const TRUSTED_AI_PROXY_STYLE_INPUTS=Object.freeze(Object.keys(compiledAIProxyInputs)
  .filter(path=>path.endsWith('.css')));
function reviewedAIProxyInput(path,root){
  if(!Object.hasOwn(compiledAIProxyInputs,path))
    throw Error('Unreviewed trusted AI Proxy input: '+path);
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Trusted AI Proxy source must not be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==compiledAIProxyInputs[path])throw Error('Trusted AI Proxy source changed; review and re-pin: '+path);
  return {bytes,hash};
}
// Resolve only reviewed, unconditional local imports, at their original
// positions. Retain the scoped rules and named cascade layers as authored.
function trustedAIProxyStyleTree(root){
  const active=new Set();
  const visit=path=>{
    if(active.has(path))throw Error('Circular trusted AI Proxy CSS import: '+path);
    active.add(path);
    const {bytes}=reviewedAIProxyInput(path,root);
    const tree=postcss.parse(bytes.toString(),{from:resolve(root,path)});
    tree.walkAtRules(/^import$/i,rule=>{
      const match=rule.params.match(/^(['"])(\.\.?\/[^'"\\]+\.css)\1$/);
      if(!match||rule.parent!==tree)throw Error('Unreviewed trusted AI Proxy CSS import: '+rule.params);
      const next=relative(root,resolve(root,dirname(path),match[2])).split(sep).join('/');
      if(!next.startsWith('projects/ai-proxy/src/'))throw Error('Trusted AI Proxy CSS import outside project: '+next);
      rule.replaceWith(...visit(next).nodes);
    });
    active.delete(path);
    return tree;
  };
  return visit('projects/ai-proxy/src/style.css');
}
export function verifyTrustedAIProxySources(root=process.cwd()){
  for(const path of Object.keys(compiledAIProxyInputs))reviewedAIProxyInput(path,root);
  trustedAIProxyStyleTree(root);
}
function reviewedCompiledAIProxy(target,path,root){
  if(!Object.hasOwn(compiledAIProxyInputs,path)||
    path.endsWith('.css')||
    !(target==='ui/tool-shell.js'||target==='ui/sidebar-tool-host.js'&&
      path==='projects/ai-proxy/trusted/admission.js'))return null;
  return reviewedAIProxyInput(path,root).hash;
}
export function trustedAIProxyStyle(root=process.cwd()){
  return transformSync(trustedAIProxyStyleTree(root).toString(),{
    loader:'css',minifyWhitespace:true,legalComments:'none'
  }).code;
}
export function assertLibraryModuleBoundary(target,path,npmName) {
  const embeddedPackage=[...npmOwners].find(([name])=>npmName===name||path.includes('node_modules/'+name+'/'));
  const packageSource=path.startsWith('src/libs/packages/');
  const wrongOwner=embeddedPackage&&embeddedPackage[1]!==target ||
    packageSource&&path.slice(4)!==target;
  const raw=path.startsWith('src/libs/vendor/')||path==='src/libs/runtime/bootstrap.js';
  const upstreamFingerprintJs=npmName==='@fingerprintjs/fingerprintjs'||
    path.includes('node_modules/@fingerprintjs/fingerprintjs/');
  // React/Vue are already reviewed standalone Page files. Rebundling one into
  // WXT (especially the SW) would defeat on-demand loading and duplicate bytes.
  const duplicateFramework=/^src\/libs\/page-frameworks\/(?:react-|vue-)\d[^/]*\.js$/.test(path);
  const swFrameworkNpm=target==='sw.js'&&
    /(?:^|\/)node_modules\/(?:react(?:-dom)?|vue|@vue\/[^/]+)(?:\/|$)/.test(path);
  const backgroundMetadata=target==='sw.js'&&['src/libs/core.js','src/libs/catalog.js'].includes(path);
  if(wrongOwner||raw||upstreamFingerprintJs||backgroundMetadata||duplicateFramework||swFrameworkNpm)
    throw Error('Preinstalled library implementation unexpectedly bundled into '+target+': '+path);
}

// Exact source bytes, purpose and bundle scope; no general local-file or project exemption.
const MARKDOWN_VIEWER_SOURCE_PINS=Object.freeze({
  "projects/markdown-viewer/src/policy.js": {
    "blob": "a247d5e3e5a37345beb6ba6dfb9bd48dde2bde29",
    "targets": [
      "sw.js",
      "markdown-viewer/markdown-viewer.js"
    ]
  },
  "projects/markdown-viewer/src/live.js": {
    "blob": "181f22eeb94b894341b38ada10279fcf77402791",
    "targets": [
      "markdown-viewer/markdown-viewer.js"
    ]
  },
  "projects/markdown-viewer/src/service.js": {
    "blob": "16fa0221dda0242adfdb8613aba1d09aa87a557e",
    "targets": [
      "sw.js"
    ]
  },
  "projects/markdown-viewer/src/render.js": {
    "blob": "fccb5ffbda1bb96eee4344db4413b438791eee63",
    "targets": [
      "markdown-viewer/markdown-viewer.js"
    ]
  },
  "projects/markdown-viewer/src/style.js": {
    "blob": "66e980fb245d579ba2144cc650b25e31dab4f3b4",
    "targets": [
      "markdown-viewer/markdown-viewer.js"
    ]
  },
  "projects/markdown-viewer/src/view.js": {
    "blob": "11b6c7a1b85065135e6d22f9c1b26cd0da7637a3",
    "targets": [
      "markdown-viewer/markdown-viewer.js"
    ]
  },
  "projects/markdown-viewer/src/vendor/marked.js": {
    "blob": "06c1eb474022d95cec8aabc14a47f2bbcd031a5f",
    "targets": [
      "markdown-viewer/markdown-viewer.js"
    ]
  },
  "projects/markdown-viewer/src/vendor/prism.js": {
    "blob": "0928589a298a80c64f798274627af11ca9e9b7bd",
    "targets": [
      "markdown-viewer/markdown-viewer.js"
    ]
  }
});
function reviewedCompiledMarkdownViewer(target,path,root){
  const row=Object.hasOwn(MARKDOWN_VIEWER_SOURCE_PINS,path)?MARKDOWN_VIEWER_SOURCE_PINS[path]:null;
  if(!row||!row.targets.includes(target))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('Markdown Viewer source cannot be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==row.blob)throw Error('Reviewed Markdown Viewer source changed: '+path);
  return hash;
}

// Reviewed TabDepot sources may enter only the fixed worker and sidebar host.
const tabShelfSidebar = ['ui/sidebar-tool-host.js'];
const tabShelfWorker = ['sw.js'];
const tabShelfPins = Object.freeze({
  'trusted/contract.js': ['7a54023b07e6308d6c0e564c4059b85a2db1dc52', [...tabShelfWorker, ...tabShelfSidebar]],
  'trusted/service.js': ['876780dfaabc8234e3f8dce0c081355b389d28ea', tabShelfWorker],
  'trusted/tab-menu.js': ['6890eaf9179dbd71617a680692e8f89d94856d48', tabShelfWorker],
  'trusted/close-tabs.js': ['f82bb603ad44e423ebe542fc5102a7edc1476c65', tabShelfWorker],
  'trusted/tool-host.js': ['ea2913be2526558c041e04a543d096c8e3cfa0e0', tabShelfSidebar],
  'src/compatibility.html': ['3109d415d3380e3de2c7954805b5ab0d71115ce3', tabShelfSidebar],
  'src/compatibility.js': ['29435cc62659859033612d2f3d5eee9e0a66ac3e', tabShelfSidebar],
  'src/main.js': ['7876cb76072ba0d63567fb731f31ca687375286f', tabShelfSidebar],
  'src/style.css': ['29de296ae59fea126bbb2206eefcaa8466c33541', tabShelfSidebar],
  'src/directory.css': ['70c40cf1811ce397eea9defd2fccb8863d960cb8', tabShelfSidebar],
});
function reviewedCompiledTabShelf(target,path,root){
  const prefix='projects/tab-depot/';
  if(!path.startsWith(prefix))return null;
  const key=path.slice(prefix.length);
  if(!Object.hasOwn(tabShelfPins,key))return null;
  const [blob,targets]=tabShelfPins[key];
  if(!targets.includes(target))return null;
  const file=resolve(root,path);
  if(realpathSync(file)!==file)throw Error('TabDepot source cannot be a symlink: '+path);
  const bytes=readFileSync(file);
  const hash=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(hash!==blob)throw Error('Reviewed TabDepot source changed: '+path);
  return hash;
}

export function modulePath(id,root) {
  if(id.startsWith('\0'))return 'virtual:'+id.slice(1).split(root).join('<root>');
  const file=id.split('?')[0];
  if(!isAbsolute(file))return 'virtual:'+id;
  const path=relative(root,file).split(sep).join('/');
  if(path.startsWith('../')||path==='..')throw Error('Build module outside repository: '+id);
  return path;
}
export function describeBundle({chunk,root=process.cwd(),lock}) {
  const modules=Object.entries(chunk.modules).map(([id,info])=>{
    const path=modulePath(id,root);
    assertLibraryModuleBoundary(chunk.fileName,path);
    const reviewedSource=reviewedPackagedTask(chunk.fileName,path,root)||
      reviewedCompiledTimeReview(chunk.fileName,path,root)||
      reviewedCompiledSendQueue(chunk.fileName,path,root)||
      reviewedCompiledWebFlow(chunk.fileName,path,root)||
      reviewedPageModifierRoute(chunk.fileName,path,root)||
      reviewedCompiledSubagentResult(chunk.fileName,path,root)||
      reviewedIndependentTaskResult(chunk.fileName,path,root)||
      reviewedCompiledWebflowMedia(chunk.fileName,path,root)||
      reviewedCompiledChatGPTImages(chunk.fileName,path,root)||
      reviewedCompiledChatGPTFiles(chunk.fileName,path,root)||
      reviewedCompiledVideoSpeed(chunk.fileName,path,root)||
      reviewedCompiledVideoSVIP(chunk.fileName,path,root)||
      reviewedCompiledVideoDownloader(chunk.fileName,path,root)||
      reviewedCompiledAdblock(chunk.fileName,path,root)||
      reviewedCompiledCookieAccounts(chunk.fileName,path,root)||
      reviewedCompiledCookiePageImport(chunk.fileName,path,root)||
      reviewedCompiledPromptShortcuts(chunk.fileName,path,root)||
      reviewedCompiledBookmarkReact(chunk.fileName,path,root)||
      reviewedCompiledKnowledge(chunk.fileName,path,root)||
      reviewedCompiledStayFocus(chunk.fileName,path,root)||
      reviewedCompiledAppOwnedBackground(chunk.fileName,path,root)||
      reviewedCompiledExtensionSettings(chunk.fileName,path,root)||
      reviewedCompiledSharedMarkdown(chunk.fileName,path,root)||
      reviewedCompiledWebClipper(chunk.fileName,path,root)||
      reviewedCompiledReadingToc(chunk.fileName,path,root)||
      reviewedCompiledMarkdownViewer(chunk.fileName,path,root)||
      reviewedCompiledTabShelf(chunk.fileName,path,root)||
      reviewedCompiledAIProxy(chunk.fileName,path,root)||
      reviewedCompiledHostStyle(chunk.fileName,path,root);
    // Moving an independent app into projects/ never grants privileged access.
    // It must retain the same exact reviewed source/target admission as examples/.
    if(!reviewedSource&&/^(?:docs\/contracts\/source-snapshots\/|examples\/|projects\/|task-packs\/|src\/vendor\/)/.test(path))
      throw Error('Historical/user/vendor code cannot enter a privileged fixed bundle: '+path);
    const row={path,renderedLength:info.renderedLength,originalLength:info.originalLength,
      ...(reviewedSource?{reviewedFirstPartyBlob:reviewedSource}:{})};
    if(path.startsWith('node_modules/')){
      const parts=path.split('/'),index=parts.lastIndexOf('node_modules');
      const count=parts[index+1].startsWith('@')?3:2;
      const packagePath=parts.slice(0,index+count).join('/'),entry=lock.packages?.[packagePath];
      if(!entry?.version||!entry.integrity)throw Error('Bundled npm module missing lock provenance: '+path);
      row.npm={name:parts.slice(index+1,index+count).join('/'),version:entry.version,
        resolved:entry.resolved,integrity:entry.integrity,...(entry.license?{license:entry.license}:{})};
    }
    return row;
  }).sort((a,b)=>a.path.localeCompare(b.path));
  if(chunk.fileName==='ui/tool-shell.js')verifyTrustedAIProxySources(root);
  return {target:chunk.fileName,modules,
    ...(typeof chunk.code==='string'?{bytes:Buffer.byteLength(chunk.code),
      sha256:createHash('sha256').update(chunk.code).digest('hex')} : {}),
    note:'Rollup module graph; renderedLength is pre-minification characters, not final bytes or browser execution proof.'};
}
export async function recordBundle(chunk) {
  const lock=JSON.parse(await readFile('package-lock.json','utf8'));
  const record=describeBundle({chunk,lock});
  // Admission must precede WXT output in serve as well as verified builds.
  // Omitting the evidence directory skips only the receipt, never source,
  // target, symlink, npm or exact reviewed-blob checks.
  const directory=process.env.OPENDESK_MODULE_EVIDENCE_DIR;
  if(!directory)return; // Passing this gate alone is not a verified build receipt.
  await writeFile(resolve(directory,encodeURIComponent(chunk.fileName)+'.json'),
    JSON.stringify(record),{flag:'wx'});
}
export async function collectBundleEvidence(directory,targets,files) {
  const names=targets.map(target=>encodeURIComponent(target)+'.json').sort();
  if(JSON.stringify((await readdir(directory)).sort())!==JSON.stringify(names))
    throw Error('Incomplete or extra fixed-entry module evidence');
  return Promise.all([...targets].sort().map(async target=>{
    const record=JSON.parse(await readFile(resolve(directory,encodeURIComponent(target)+'.json'),'utf8'));
    const output=files.find(file=>file.path===target);
    if(record.target!==target||!record.modules?.length||!output||
       record.bytes!==undefined&&(record.bytes!==output.bytes||record.sha256!==output.sha256))
      throw Error('Module evidence does not match verified package: '+target);
    return {...record,bytes:output.bytes,sha256:output.sha256};
  }));
}

// Preserve failed attempts separately. A partial build/module graph is never a
// passed package receipt, even if an older build-<mode>.json is still present.
export async function recordBuildFailure({directory,evidence,mode,attemptId=randomUUID(),error,sourceInputs=[]}) {
  await mkdir(evidence,{recursive:true});
  const path=resolve(evidence,`build-${mode}-failed-${Date.now()}-${randomUUID()}.json`);
  // Invalidate the old success before reading possibly incomplete diagnostics.
  await writeFile(resolve(evidence,`build-${mode}-latest.json`),JSON.stringify({status:'failed',mode,attemptId,diagnostic:path})+'\n');
  const bundleModules=[],diagnosticErrors=[];
  if(directory) {
    let names=[];
    try{names=(await readdir(directory)).sort();}
    catch(error){diagnosticErrors.push({path:directory,message:error.message});}
    for(const name of names)try {
      bundleModules.push(JSON.parse(await readFile(resolve(directory,name),'utf8')));
    } catch(error){diagnosticErrors.push({path:name,message:error.message});}
  }
  // WXT wraps the Rollup error in Error(..., {cause}). Preserve the real size
  // violation even when the top-level error only says "Failed to build sw".
  const causes=[],seen=new Set();let size;
  for(let current=error;current!==undefined&&!seen.has(current)&&causes.length<8;current=current?.cause) {
    seen.add(current);
    causes.push({message:current?.message??String(current),...(current?.code?{code:current.code}:{})});
    if(!size&&typeof current?.target==='string'&&Number.isSafeInteger(current.bytes)&&
       Number.isSafeInteger(current.budgetBytes)&&current.budgetBytes>0&&current.bytes>current.budgetBytes)
      size={target:current.target,bytes:current.bytes,budgetBytes:current.budgetBytes,
        excessBytes:current.bytes-current.budgetBytes};
  }
  await writeFile(path,JSON.stringify({status:'failed',mode,attemptId,packageVerified:false,sourceInputs,
    error:{...causes[0],...(causes.length>1?{causes:causes.slice(1)}:{}),...size},bundleModules,diagnosticErrors,
    note:'Partial failed build diagnostics only; renderedLength is pre-minification, not final module bytes.'},null,2)+'\n',{flag:'wx'});
  return path;
}
