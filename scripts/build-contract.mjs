import {BUILTIN_CATALOG} from '../src/libs/catalog.js';

export function pageCoreCatalogSource(catalog=BUILTIN_CATALOG) {
  const libraries=Object.fromEntries(Object.entries(catalog.libraries)
    .filter(([,library])=>library.default&&library.worlds.includes('USER_SCRIPT'))
    .map(([id,{version,methods}])=>[id,{default:true,version,methods}]));
  return 'export const BUILTIN_ABI='+JSON.stringify(catalog.abi)+';\n'+
    'export const BUILTIN_CATALOG='+JSON.stringify({libraries})+';\n';
}
// Two exact HTML surfaces, only ONE audited fixed classic Host.
export {SIDEPANEL_DOCUMENT_PATH,APP_DOCUMENT_PATH} from '../src/tool-document-url.js';
// Only reviewed PNG exports are public assets. The SVG source and original
// WebP artwork stay under src/, outside the package.
export const BRAND_ICONS=Object.freeze([
  {size:16,bytes:808,sha256:'5688d422fb18b92a4ea1f16807e2c5e64ebece7843b4e8b64343f4d54c6dd847'},
  {size:20,bytes:1058,sha256:'750df1f4a147cd231fcf71d3a1da1c789627b938430150698603f68fc54548f9'},
  {size:24,bytes:1328,sha256:'6fdf4c09d94862fa85f5f19c090300ad4b790bc5767dcb1a14d27c13b2d0a65f'},
  {size:32,bytes:1900,sha256:'8f7deef948a4b9e9ab7f3b06193df51a64ba967d959e731ffa91acc78a9912fa'},
  {size:48,bytes:3161,sha256:'eb660014b92c1bdcccb112e6ccec96eb7a9d7d56297c1c4ebb61eb4c1d4881f3'},
  {size:128,bytes:12225,sha256:'6037c2f151b419ddfc766c6e7e9865d8ed794090a95094d355bfe7318d5c0ef0'}
].map(row=>Object.freeze({...row,
  source:`src/assets/branding/graydove-${row.size}.png`,output:`icons/graydove-${row.size}.png`
})));
export const PACKAGE_ENTRIES = Object.freeze({
  'native-agent/http-relay-settings': './src/native-agent/http-relay-settings.js',
  'network-request': './src/platform/chrome/network-request.js',
  sw: './src/sw.js',
  'ui/tool-shell': './src/ui/tool-shell.js',
  'cloud-control/cloud-runner': './src/entrypoints/cloud-runner.js',
  'ui/stay-focus-controls': './src/entrypoints/stay-focus-controls.js',
  'ui/trusted-cookie-ui': './src/entrypoints/trusted-cookie-ui.js',
  'ui/sidebar-tool-host': './src/entrypoints/sidebar-tool-host.js',
  'ui/cloud-console': './src/ui/cloud-control-console.js',
  'ui/marketplace': './src/marketplace/page.js',
  'marketplace/market-host': './src/marketplace/external.js',
  'native-agent/settings': './src/native-agent/settings.js',
  'native-agent/transport': './src/native-agent/transport.js',
  'knowledge/knowledge-host': './src/knowledge/service.js',
  'platform/context-menus': './src/entrypoints/context-menus.js',
  'cloud-control/cloud-host': './src/cloud-control/service.js',
  'time-review/time-review-host': './src/entrypoints/time-review-host.js',
  'stay-focus/blocked': './projects/stay-focus/trusted/blocked.js',
  'sidebar-tools/preinstall-intent': './src/entrypoints/preinstall-intent.js',
  'agents/health': './src/agents/health.js',
  'agents/health-host': './src/entrypoints/health-host.js',
  'agents/selection-entry': './src/agents/selection-entry.js',
  'agents/bootstrap': './src/agents/bootstrap.js',
  'agents/page-agent': './src/agents/page-agent.js',
  'agents/page-relay': './src/agents/page-relay.js',
  'agents/chatgpt-fixed-bridge': './src/entrypoints/chatgpt-fixed-bridge.js',
  'markdown-viewer/markdown-viewer': './src/entrypoints/markdown-viewer.js',
  'agents/gemini-fixed-send-queue': './src/entrypoints/gemini-fixed-send-queue.js',
  'agents/web-task-content': './src/entrypoints/web-task-content.js',
  'framework/sdk-main': './src/framework/sdk/entry.js',
  'scripting/packaged/page-session': './src/scripting/packaged/page-session.js',
  'scripting/sandbox/sandbox': './src/scripting/sandbox/sandbox.js',
  'sidebar-tools/bridge': './src/sidebar-tools/bridge.js',
  // Opt-in opaque iframe UI entry, with externally shared pinned React.
  'sidebar-shared-ui': './src/entrypoints/sidebar-shared-ui.js',
  'scripting/sandbox/worker-runtime': './src/scripting/sandbox/worker-runtime.js',
  'libs/runtime/page-core': './src/entrypoints/page-core.js',
  'libs/packages/lodash': './src/entrypoints/lodash.js',
  'libs/packages/dayjs': './src/entrypoints/dayjs.js',
  'libs/packages/js-cookie': './src/entrypoints/js-cookie.js',
  'libs/packages/crypto-js': './src/entrypoints/crypto-js.js',
  'libs/packages/file-saver': './src/entrypoints/file-saver.js',
  'libs/packages/query-string': './src/entrypoints/query-string.js',
  'libs/packages/axios': './src/entrypoints/axios.js',
  'libs/packages/store': './src/entrypoints/store.js',
  'libs/packages/cheerio': './src/entrypoints/cheerio.js'
});

// These are project-owned engineering budgets, not Chrome MV3 size limits.
// Keep the fixed, self-contained classic bundles and security scanners.
// Development allows 8 MiB per fixed generated JS entry. Production keeps
// its existing per-entry caps and non-blocking review lines.
// SW production has a 2 MiB hard cap and a 512 KiB review line.
// Ordinary production JS retains the 512 KiB cap.
// The fixed Side Panel / catalog host entry ui/tool-shell.js has a 3 MiB
// production cap, with a non-blocking 2 MiB review line.
// This is an engineering budget, not a Chrome size limit, runtime permission
// grant or security exemption.
// The Sidebar Tool Host combines the existing installer, audited tool services
// and isolated development bridge. Give this fixed entry 1 MiB in production
// rather than repeatedly tuning the previous 516 KiB cap for small additions.
// WXT and package verification consume this same limit; all source/CSP checks remain.
export const SIDEBAR_TOOL_HOST_BYTES=1024*1024;
// The trusted settings entry now embeds the existing React Workspace. Its
// measured 530,465 B bundle exceeds the ordinary 512 KiB engineering budget.
// Give only this exact production entry 576 KiB; retain the fixed-source/CSP gates.
export const SETTINGS_WORKSPACE_BYTES=576*1024;
export const BUILD_POLICY = Object.freeze({productionBytes: 512 * 1024, fixedEntryReviewBytes: 320 * 1024, toolShellProductionBytes: 3 * 1024 * 1024, toolShellDevelopmentBytes: 8 * 1024 * 1024, toolShellReviewBytes: 2 * 1024 * 1024, serviceWorkerProductionBytes: 2 * 1024 * 1024, serviceWorkerReviewBytes: 512 * 1024, developmentBytes: 8 * 1024 * 1024, splitChunks: false, runtimeChunk: false, formats: ['iife'], sourcemap: {production: false, development: true}});
// Existing reader/CLI limits, shared by the build and package verifier. These
// are separate from the unchanged generated-entry budget above.
export const RESOURCE_LIMITS = Object.freeze({vendorBytes:128 * 1024, manifestBytes:8192, licenseBytes:8192});
export function entryByteBudget(target, mode='production') {
  if(!['production','development'].includes(mode))throw Error('Unknown build mode: '+mode);
  if(mode==='development')return BUILD_POLICY.developmentBytes;
  if(target==='sw.js')return BUILD_POLICY.serviceWorkerProductionBytes;
  if(target==='ui/tool-shell.js')return BUILD_POLICY.toolShellProductionBytes;
  if(target==='ui/sidebar-tool-host.js')return SIDEBAR_TOOL_HOST_BYTES;
  if(target==='native-agent/settings.js')return SETTINGS_WORKSPACE_BYTES;
  return BUILD_POLICY.productionBytes;
}
export const FIXED_OUTPUTS = Object.freeze(Object.fromEntries(Object.keys(PACKAGE_ENTRIES).filter(name => name !== 'sw').map(name => [name.split('/').at(-1), name + '.js'])));

// Deliberately not a WXT executable entry or web-accessible MAIN resource.
// It is only passed as verified text to approved chrome.userScripts USER_SCRIPT worlds.
// The catalog is the only authored registry; build allowlists derive from it.
export const PINNED_USER_SCRIPT_LIBRARIES=Object.freeze(Object.fromEntries(
  Object.values(BUILTIN_CATALOG.libraries).filter(row=>row.origin==='vendor').map(row=>[
    row.id,Object.freeze({id:row.id,version:row.version,output:row.output,bytes:row.bytes,
      sha256:row.sha256,licenseOutput:row.licensePath,licenseSha256:row.licenseSha256})
  ])
));
