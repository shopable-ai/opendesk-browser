import {readdir, readFile, stat} from 'node:fs/promises';
import {join, resolve, dirname, basename} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {load} from 'cheerio';
import {PACKAGE_ENTRIES, FIXED_OUTPUTS, BUILD_POLICY, PINNED_USER_SCRIPT_LIBRARIES, RESOURCE_LIMITS, entryByteBudget, SIDEPANEL_DOCUMENT_PATH, APP_DOCUMENT_PATH, BRAND_ICONS} from './build-contract.mjs';
import {REQUIRED_BROWSER_API_PERMISSIONS, OPTIONAL_PLUGIN_API_PERMISSIONS, REQUIRED_HOST_PATTERNS} from '../src/platform/chrome/permission-gate.js';
import {SDK_RESOURCE_PATHS, SDK_RESOURCE_MANIFEST} from '../src/framework/sdk/resource-contract.js';
import {BUILTIN_CATALOG,BUILTIN_RESOURCE_PATHS,BUILTIN_RUNTIME_CATALOG} from '../src/libs/catalog.js';
import {PAGE_FRAMEWORK_RUNTIMES,PAGE_FRAMEWORK_RESOURCE_LIMIT,PAGE_BROWSER_PRIVATE_FILES,PAGE_BROWSER_COMPILER,PAGE_BROWSER_COMPILER_RESOURCE_LIMIT} from '../src/libs/page-frameworks/contract.js';
import {BROWSER_EDITION_RECORD,STANDARD_BROWSER_NAME,DEVELOPER_BROWSER_NAME,BROWSER_MENU_SHORT_NAME,readEditionRecord} from './browser-editions-r245.mjs';
import {inspectWorkspaceStyle} from './build-workspace-style.mjs';
import {trustedToolShellStyle,trustedAIProxyStyle,TRUSTED_AI_PROXY_STYLE} from './bundle-provenance.mjs';
import {readOfficialSources,createOfficialToolResources,officialToolVersionReport} from './build-official-tools.mjs';
import {createOfficialPageResources} from './build-official-pages.mjs';
import {OFFICIAL_CATALOG_PATH,officialPackagePath} from '../src/sidebar-tools/official-catalog.js';
import {resolveMarketChannel,resolvePackagedMarketChannel,marketExternalConnectable,MARKET_CHANNEL_PATH,verifyDiscoveryRelay} from './market-channel.mjs';
import {PACKAGED_TASK_RESOURCES,verifyPackagedTaskResources} from './packaged-task-resources.mjs';
import {assertFingerprintJsResources} from './pack-archive.mjs';
import {verifyReleaseHostCapabilities, hostCapabilityArguments} from './verify-release-host-capabilities.mjs';
import {verifyPackageBuiltinUpgrade} from './verify-builtin-upgrade.mjs';
const require = createRequire(import.meta.url);
const {parse} = require('acorn');
// Only React/ReactDOM 19.2.0's npm-locked implementation can inherit the
// checked-in ui/tool-shell.js DOM input tracker descriptor-read exception.
// Dependency upgrades require a new, independent security review.
const reviewedReact19Lock = (() => {
  const pkg=require('../package.json'), lock=require('../package-lock.json').packages;
  return pkg.dependencies?.react==='19.2.0' &&
    pkg.dependencies?.['react-dom']==='19.2.0' &&
    lock?.['node_modules/react']?.version==='19.2.0' &&
    lock['node_modules/react'].integrity==='sha512-tmbWg6W31tQLeB5cdIBOicJDJRR2KzXsV7uSK9iNfLWQ5bIZfxuPEHp7M8wiHyHnn0DD1i7w3Zmin0FtkrwoCQ==' &&
    lock?.['node_modules/react-dom']?.version==='19.2.0' &&
    lock['node_modules/react-dom'].integrity==='sha512-UlbRu4cAiGaIewkPyiRGJk0imDN2T3JjieT6spoL2UeSf5od4n5LB/mQ4ejmxhCFT1tYe8IvaFulzynWovsEFQ==';
})();
export {PACKAGE_ENTRIES, FIXED_OUTPUTS, BUILD_POLICY, SDK_RESOURCE_MANIFEST};
export const BUILD_CONTRACT_SOURCE = 'scripts/build-contract.mjs';
export const BUILTIN_RESOURCE_MANIFEST=BUILTIN_CATALOG.resourceManifest;
export const SANDBOX_HTML = 'scripting/sandbox/sandbox.html';
export const TOOL_SANDBOX_HTML = 'sidebar-tools/sandbox.html';
export const TOOL_SANDBOX_META_CSP = "default-src 'none'; script-src 'self' blob:; style-src 'unsafe-inline'; img-src data: blob:; connect-src 'none'; child-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
export const TOOL_HOST_META_CSP = "frame-src 'self'";
export const NETWORK_REQUEST_META_CSP = "default-src 'none'; script-src 'self'; connect-src http://127.0.0.1:43121; base-uri 'none'; form-action 'none'";
export const HTTP_RELAY_META_CSP = "default-src 'none'; script-src 'self'; style-src 'self'; connect-src http://127.0.0.1:43122; base-uri 'none'; form-action 'none'";
export const WORKSPACE_HOST_META_CSP = "frame-src 'self' http://127.0.0.1:* http://localhost:*";
export const CONTROL_WORKER = 'scripting/sandbox/worker-runtime.js';
export const EXTENSION_CSP = "script-src 'self'; object-src 'self'";
export const SANDBOX_META_CSP = "default-src 'none'; script-src 'self' 'unsafe-eval'; worker-src blob:; connect-src 'none'; child-src 'none'; img-src 'none'; style-src 'none'; base-uri 'none'; form-action 'none'";
export const SANDBOX_CSP = "sandbox allow-scripts; default-src 'none'; script-src 'self' 'unsafe-eval' blob:; worker-src blob:; connect-src 'none'; child-src 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'";
export const SDK_MAIN_WAR = Object.freeze([{resources: ['framework/sdk-main.js'], matches: ['http://*/*', 'https://*/*']}]);
// Static internal restriction pages can be loaded as DNR redirect targets,
// not as arbitrary extension scripts. Require the exact reviewed paths.
export const FOCUS_BLOCK_RESOURCES=Object.freeze([
  'stay-focus/blocked-quota.html','stay-focus/blocked-schedule.html',
  'stay-focus/blocked-session.html','stay-focus/blocked-always.html'
]);
// First-party managed-site v3 uses these four immutable DNR redirect pages.
// Never admit wildcard paths or JS into web-accessible resources.
export const MANAGED_SITE_BLOCK_RESOURCES=Object.freeze([
  'managed-site/blocked-quota.html','managed-site/blocked-schedule.html',
  'managed-site/blocked-session.html','managed-site/blocked-always.html'
]);
export const APPROVED_WEB_ACCESSIBLE_RESOURCES=Object.freeze([...SDK_MAIN_WAR,
  {resources:[...FOCUS_BLOCK_RESOURCES],matches:['http://*/*','https://*/*']},
  {resources:[...MANAGED_SITE_BLOCK_RESOURCES],matches:['http://*/*','https://*/*']}]);
// Site-specific entries stay in the isolated world. The SDK scripts keep
// their own, unchanged scopes and worlds.
export const CHATGPT_FIXED_BRIDGE_CONTENT_SCRIPT=Object.freeze({
  matches:['https://chatgpt.com/*'],js:['agents/chatgpt-fixed-bridge.js'],
  run_at:'document_idle',all_frames:false,world:'ISOLATED'
});
export const GEMINI_FIXED_QUEUE_CONTENT_SCRIPT=Object.freeze({
  matches:['https://gemini.google.com/*','https://chat.deepseek.com/a/chat/s/*','https://chat.deepseek.com/'],js:['agents/gemini-fixed-send-queue.js'],
  run_at:'document_idle',all_frames:false,world:'ISOLATED'
});
export const SDK_AUTOMATIC_CONTENT_SCRIPTS = Object.freeze([
  {matches:['http://*/*','https://*/*'],js:['agents/page-relay.js'],run_at:'document_start',all_frames:true,world:'ISOLATED'},
  {matches:['http://*/*','https://*/*'],js:['framework/sdk-main.js'],run_at:'document_start',all_frames:true,world:'MAIN'}
]);
// Local file viewer stays isolated; its own MIME and extension checks run before reading.
export const MARKDOWN_VIEWER_CONTENT_SCRIPT=Object.freeze({
  matches:['file:///*'],js:['markdown-viewer/markdown-viewer.js'],
  run_at:'document_idle',all_frames:false,world:'ISOLATED'
});
export const FIXED_ASSETS = Object.freeze({
  '_locales/en/messages.json': {bytes:161,sha256:'fdef0f4b40babaf31fe728941db7d12a4547742076a64b38a92457099b6fab04'},
  '_locales/zh_CN/messages.json': {bytes:158,sha256:'fa7f43cf0e5a46b3e298bb1612de3e3bafa8ab80774bebd3323a3688cfb0857c'},
  'licenses/markdown-viewer-MIT.txt': {bytes:4393,sha256:'464f39d353d7c9046ee8bc144e6ff0a177f4cde1dc3538a428edc3b69c5e3c2d'},
  ...Object.fromEntries(BRAND_ICONS.map(({output,bytes,sha256})=>[output,{bytes,sha256}])),
  'licenses/video-downloader-mux-Apache-2.0.txt': {bytes: 11342, sha256: '1a3c5bb355ae9ea7f0e8e92836b72189c7acf85a487dd8706d5f1dfff9bf7d3d'},
  'licenses/shared-ui-third-party-notices.txt': {bytes: 12986, sha256: 'e4135b8c9ef1f90616ebf63e55708a91f020f5a726f2bc7c5484aac00bafdcb8'},
  'icons/notification.png': {bytes: 595, sha256: 'efb5caddc95697204e98f9e7319119095ea195fa02448904bc985e90e96d4de6'},
  'licenses/todo-user-vue-MIT.txt': {bytes: 1096, sha256: 'e301f131f52747f87193c4a41d3d5c09e6c021cc664a6a3101a2213635f03f29'},
  'licenses/jquery-MIT.txt': {bytes: 1097, sha256: 'd4db9ebe6f29f5168eac45ad713f055623ac5d0dcd5ba92da23d650ae012020d'}
});
const HTML_REFERENCES = Object.freeze({
  'native-agent/http-relay.html': ['../ui/design-tokens.css','settings.css','http-relay-settings.js'],
  'network-request.html': ['network-request.js'],
  [SIDEPANEL_DOCUMENT_PATH]: ['ui/design-tokens.css', 'ui/design-system.css', 'ui/tool-shell.css', 'ui/time-review.css', 'ui/cloud-hosting.css', 'ui/extension-center.css', 'ui/sidebar-tool-host.js', 'ui/stay-focus-controls.js', 'ui/trusted-cookie-ui.js', 'ui/tool-shell.js'],
  [APP_DOCUMENT_PATH]: ['ui/design-tokens.css', 'ui/design-system.css', 'ui/tool-shell.css', 'ui/time-review.css', 'ui/cloud-hosting.css', 'ui/extension-center.css', 'ui/sidebar-tool-host.js', 'ui/stay-focus-controls.js', 'ui/trusted-cookie-ui.js', 'ui/tool-shell.js'],
  'ui/cloud-control.html': ['design-tokens.css', 'design-system.css', 'cloud-control-console.css', 'cloud-console.js'],
  'cloud-control/runner.html': ['cloud-runner.js'],
  'native-agent/settings.html': ['../ui/design-tokens.css', 'settings.css', 'settings.js'],
  'native-agent/workspace.html': ['workspace.css','settings.js'],
  'ui/target-bootstrap.html': ['../agents/bootstrap.js'],
  [SANDBOX_HTML]: ['sandbox.js'],
  [TOOL_SANDBOX_HTML]: ['bridge.js'],
  ...Object.fromEntries(['quota','schedule','session','always'].map(reason=>[
    'stay-focus/blocked-'+reason+'.html',['./blocked.css','./blocked.js']])),
  ...Object.fromEntries(['quota','schedule','session','always'].map(reason=>[
    'managed-site/blocked-'+reason+'.html',['./blocked.css']]))
});
// These existing Settings links navigate within one packaged document; they
// are not executable resource inputs. Keep the admission exact and separate
// from the script/stylesheet reference list.
const HTML_NAVIGATION_REFERENCES = Object.freeze({
  'native-agent/settings.html': ['#chatgpt-images']
});
const generatedJS = ['sw.js', ...Object.values(FIXED_OUTPUTS)].sort();
const vendorJS = [BUILTIN_CATALOG.bootstrap,...Object.values(PINNED_USER_SCRIPT_LIBRARIES).map(row => row.output)];
const frameworkJS=Object.values(PAGE_FRAMEWORK_RUNTIMES).map(row=>row.output);
const frameworkLicenses=Object.values(PAGE_FRAMEWORK_RUNTIMES).map(row=>row.licensePath);
const officialSource=await readOfficialSources();
const officialPaths=[OFFICIAL_CATALOG_PATH,...officialSource.tools.map(row=>officialPackagePath(row.id))];
// The builder also admits one exact pinned local-review resource while its
// catalog descriptor stays blocked. Verify that same reviewed resource set.
const officialPagePaths=[...(await createOfficialPageResources()).resources.keys()];
// Both editions must ship the exact same reviewed private compiler closure.
const browserCompilerJS=PAGE_BROWSER_PRIVATE_FILES.map(row=>row.output).filter(path=>path.endsWith('.js'));
const browserCompilerESM=PAGE_BROWSER_PRIVATE_FILES.filter(row=>row.output.endsWith('.mjs'));
const expectedJS=[...generatedJS,...vendorJS,...frameworkJS,...browserCompilerJS].sort();
const required=['manifest.json',BROWSER_EDITION_RECORD,MARKET_CHANNEL_PATH,SDK_RESOURCE_MANIFEST,BUILTIN_RESOURCE_MANIFEST,
    ...PACKAGED_TASK_RESOURCES.map(row=>row.path),
    'licenses/shared-ui-third-party-notices.txt',
    ...BUILTIN_RESOURCE_PATHS,...frameworkLicenses,...browserCompilerESM.map(row=>row.output),
    PAGE_BROWSER_COMPILER.licensePath,
    ...Object.keys(HTML_REFERENCES),'stay-focus/blocked.css','managed-site/blocked.css','ui/design-tokens.css','ui/design-system.css','ui/tool-shell.css',TRUSTED_AI_PROXY_STYLE,'ui/time-review.css','ui/cloud-hosting.css','ui/extension-center.css','ui/cloud-control-console.css','native-agent/settings.css','native-agent/workspace.css',...officialPaths,...officialPagePaths,...expectedJS,...Object.keys(FIXED_ASSETS)].sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export async function verifyExtensionLocales(directory) {
  const resources=Object.keys(FIXED_ASSETS).filter(path=>path.startsWith('_locales/'));
  if(!same(resources,['_locales/en/messages.json','_locales/zh_CN/messages.json']))
    throw new Error('Unexpected extension locale resource set');
  for(const file of resources){
    const bytes=await readFile(join(directory,file)),expected=FIXED_ASSETS[file];
    if(bytes.length!==expected.bytes||digest(bytes)!==expected.sha256)
      throw new Error(`Asset integrity mismatch in ${file}`);
    let messages;
    try { messages=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)); }
    catch { throw new Error(`Invalid extension locale JSON: ${file}`); }
    const entry=messages?.extensionDescription,text=entry?.message;
    if(!same(Object.keys(messages||{}),['extensionDescription'])||
       !same(Object.keys(entry||{}),['message'])||typeof text!=='string'||
       !text||text.trim()!==text||[...text].length>132||
       /[\u0000-\u001f\u007f-\u009f\u061c\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/.test(text))
      throw new Error(`Invalid extension description metadata: ${file}`);
  }
  return resources;
}
// All fixed generated JS has an 8 MiB development cap. Production retains
// SW's 2 MiB cap (512 KiB review), tool-shell's 5 MiB cap (2 MiB review),
// sidebar-tool-host's 6 MiB cap and the ordinary 512 KiB cap.
// AST/CSP and exact-package guards remain.
if (!same(BUILD_POLICY, {productionBytes: 512 * 1024, fixedEntryReviewBytes: 320 * 1024, toolShellProductionBytes: 5 * 1024 * 1024, toolShellDevelopmentBytes: 8 * 1024 * 1024, toolShellReviewBytes: 2 * 1024 * 1024, serviceWorkerProductionBytes: 2 * 1024 * 1024, serviceWorkerReviewBytes: 512 * 1024, developmentBytes: 8 * 1024 * 1024, splitChunks: false, runtimeChunk: false, formats: ['iife'], sourcemap: {production: false, development: true}})) throw new Error('Unexpected build policy contract');
if (Object.entries(PACKAGE_ENTRIES).some(([name]) => name !== 'sw' && FIXED_OUTPUTS[name.split('/').at(-1)] !== `${name}.js`)) throw new Error('Unexpected fixed output contract');
if (!Object.isFrozen(SDK_RESOURCE_PATHS) || !same(SDK_RESOURCE_PATHS, ['framework/sdk-main.js', 'agents/page-relay.js']) || SDK_RESOURCE_MANIFEST !== 'framework/sdk-resources.json') throw new Error('Unexpected SDK resource contract');
export async function filesAt(root, prefix = '') {
  const list = [];
  for (const item of await readdir(join(root, prefix), {withFileTypes: true})) {
    const name = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.isSymbolicLink()) throw new Error(`Symlink forbidden in artifact: ${name}`);
    if (item.isDirectory()) list.push(...await filesAt(root, name));
    else if (item.isFile()) list.push(name);
    else throw new Error(`Non-file forbidden in artifact: ${name}`);
  }
  return list.sort();
}
export async function packageFingerprint(root) {
  const files = [];
  for (const path of await filesAt(root)) {
    const bytes = await readFile(join(root, path));
    files.push({path, bytes: bytes.length, sha256: digest(bytes)});
  }
  return {packageHash: digest(JSON.stringify(files)), hashRecipe: 'SHA256 UTF-8 JSON.stringify(path-sorted [{path,bytes,sha256}]); exact file bytes', files};
}
export async function createSdkResourceManifest(directory) {
  const root = resolve(directory), resources = [];
  for (const path of SDK_RESOURCE_PATHS) {
    const bytes = await readFile(join(root, path));
    resources.push({path, bytes: bytes.length, sha256: digest(bytes)});
  }
  return {schemaVersion: 1, resources};
}
export async function verifySdkResourceManifest(directory) {
  const root = resolve(directory);
  const bytes = await readFile(join(root, SDK_RESOURCE_MANIFEST));
  if (bytes.length > 8192) throw new Error(`SDK resource manifest exceeds reader size limit: ${SDK_RESOURCE_MANIFEST}`);
  let manifest;
  try { manifest = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes)); }
  catch { throw new Error(`Invalid SDK resource manifest JSON: ${SDK_RESOURCE_MANIFEST}`); }
  const fields = (value, keys) => value && typeof value === 'object' && !Array.isArray(value) &&
    same(Object.keys(value).sort(), [...keys].sort());
  if (!fields(manifest, ['schemaVersion', 'resources']) || manifest.schemaVersion !== 1 ||
      !Array.isArray(manifest.resources) || manifest.resources.length !== SDK_RESOURCE_PATHS.length ||
      !manifest.resources.every((entry, index) => fields(entry, ['path', 'bytes', 'sha256']) &&
        entry.path === SDK_RESOURCE_PATHS[index] && Number.isSafeInteger(entry.bytes) && entry.bytes > 0 &&
        entry.bytes <= BUILD_POLICY.productionBytes && typeof entry.sha256 === 'string' && entry.sha256.length === 64 && /^[a-f0-9]{64}$/.test(entry.sha256)))
    throw new Error(`Invalid SDK resource manifest schema: ${SDK_RESOURCE_MANIFEST}`);
  const actual = await createSdkResourceManifest(root);
  for (const [index, entry] of actual.resources.entries()) {
    const expected = manifest.resources[index];
    if (entry.bytes !== expected.bytes || entry.sha256 !== expected.sha256) throw new Error(`SDK resource integrity mismatch in ${entry.path}`);
  }
  return actual;
}
export async function createBuiltinResourceManifest(directory) {
  const root=resolve(directory),resources=[];
  const paths=BUILTIN_RESOURCE_PATHS;
  for(const path of paths) {
    const bytes=await readFile(join(root,path));
    resources.push({path,bytes:bytes.length,sha256:digest(bytes)});
  }
  return {format:'opendesk.builtin-resources.v2',abi:BUILTIN_CATALOG.abi,
    catalogSha256:digest(Buffer.from(JSON.stringify(BUILTIN_RUNTIME_CATALOG))),resources};
}
export async function verifyBuiltinResourceManifest(directory) {
  const root=resolve(directory);
  const bytes=await readFile(join(root,BUILTIN_RESOURCE_MANIFEST));
  if(bytes.length>RESOURCE_LIMITS.manifestBytes)throw new Error('Builtin library manifest exceeds '+RESOURCE_LIMITS.manifestBytes+' bytes');
  let row;try{row=JSON.parse(bytes.toString('utf8'));}catch{throw new Error('Malformed built-in library manifest');}
  const generated=await createBuiltinResourceManifest(root);
  if(!same(Object.keys(row||{}).sort(),Object.keys(generated).sort())||
    !same(row,generated))throw new Error('Built-in library checksum, ABI, license or catalog drift');
  // Resources also include the Controller Worker runtime. Only explicitly
  // declared npm license artifacts have the small-text size constraint;
  // runtime scripts stay protected by the full resource hash comparison above.
  for(const licensePath of Object.values(BUILTIN_CATALOG.libraries).map(row=>row.licensePath)) {
    const license=generated.resources.find(item=>item.path===licensePath);
    if(!license||license.bytes<50||license.bytes>RESOURCE_LIMITS.licenseBytes)
      throw new Error('Built-in npm license notice missing or oversized: '+licensePath);
  }
  for(const pinned of [BUILTIN_CATALOG.bootstrap,...Object.values(PINNED_USER_SCRIPT_LIBRARIES).map(row=>row.output)]){
    const info=generated.resources.find(row=>row.path===pinned);
    const vendor=Object.values(PINNED_USER_SCRIPT_LIBRARIES).find(row=>row.output===pinned);
    if(!info||info.sha256!==(vendor?.sha256||BUILTIN_CATALOG.bootstrapSha256)||
       (vendor&&info.bytes!==vendor.bytes))
      throw new Error('Pinned raw library source drift: '+pinned);
  }
  assertFingerprintJsResources(generated.resources, row, BUILTIN_CATALOG.libraries.fingerprintjs);
  return generated;
}
export function verifyManifest(manifest,{mode='production',source=false,edition='standard',channel=resolveMarketChannel({mode})}={}) {
  if(manifest.name!==(edition==='developer'?DEVELOPER_BROWSER_NAME:STANDARD_BROWSER_NAME))
    throw Error('Extension manifest name differs from root manifest.json branding');
  if(manifest.short_name!==BROWSER_MENU_SHORT_NAME)
    throw Error('Extension short_name differs from root manifest.json branding');
  if(manifest.action?.default_title!==(source?'打开侧边栏':'打开 '+manifest.name))
    throw Error('Extension toolbar label must follow emitted manifest brand');
  if(manifest.default_locale!=='en'||manifest.description!=='__MSG_extensionDescription__')
    throw Error('Extension description must use reviewed en/zh_CN metadata');
  const fields = ['manifest_version', 'name', 'short_name', 'version', 'description', 'default_locale', 'minimum_chrome_version', 'permissions', 'optional_permissions', 'host_permissions', 'background', 'icons', 'action', 'side_panel', 'options_ui', 'content_security_policy', 'incognito', 'sandbox', 'web_accessible_resources', 'content_scripts'];
  if(Object.hasOwn(manifest,'version_name')){
    if(typeof manifest.version_name!=='string'||!manifest.version_name.trim())
      throw new Error('Invalid extension display version');
    fields.push('version_name');
  }
  if (manifest.manifest_version !== 3 || manifest.background?.type || manifest.action?.default_popup) throw new Error('Expected MV3 worker and action window entry');
  if (manifest.minimum_chrome_version !== '138') throw new Error('Expected independently qualified minimum Chrome 138');
  if (!same(manifest.permissions, REQUIRED_BROWSER_API_PERMISSIONS)) throw new Error('Unexpected required browser API permissions');
  if (!same(manifest.optional_permissions, OPTIONAL_PLUGIN_API_PERMISSIONS)) throw new Error('Unexpected optional plugin API permissions');
  if (!same(manifest.host_permissions, REQUIRED_HOST_PATTERNS)) throw new Error('Expected default all-site host permission');
  if (!same(manifest.content_security_policy, {extension_pages: EXTENSION_CSP, sandbox: SANDBOX_CSP})) throw new Error('Unexpected CSP');
  if (!same(manifest.sandbox, {pages: [SANDBOX_HTML, TOOL_SANDBOX_HTML]})) throw new Error('Unexpected sandbox boundary');
  if (!same(manifest.background, {service_worker: 'sw.js'})) throw new Error('Unexpected or missing worker entry');
  const icons=Object.fromEntries(BRAND_ICONS.map(row=>[row.size,row.output]));
  if (!same(manifest.icons,icons)) throw new Error('Unexpected extension brand icons');
  if (!same(Object.keys(manifest.action || {}).sort(), ['default_icon','default_title']) ||
      !same(manifest.action.default_icon,icons)) throw new Error('Unexpected action resource/entry');
  if (!same(manifest.side_panel, {default_path: SIDEPANEL_DOCUMENT_PATH})) throw new Error('Unexpected or missing Side Panel entry');
  if (!same(manifest.options_ui, {page:'native-agent/settings.html',open_in_tab:true})) throw new Error('Unexpected Native Agent settings exposure');
  if (manifest.incognito !== 'not_allowed') throw new Error('Unexpected incognito policy');
  if (!same(manifest.web_accessible_resources, APPROVED_WEB_ACCESSIBLE_RESOURCES)) throw new Error('Unexpected web accessible resources');
  if (!same(manifest.content_scripts, [CHATGPT_FIXED_BRIDGE_CONTENT_SCRIPT, GEMINI_FIXED_QUEUE_CONTENT_SCRIPT, ...SDK_AUTOMATIC_CONTENT_SCRIPTS, MARKDOWN_VIEWER_CONTENT_SCRIPT]))
    throw new Error('Only the origin-limited isolated ChatGPT Bridge and Gemini queue and the two unchanged SDK fixed scripts may auto-install');
  if (manifest.optional_host_permissions)
    throw new Error('Unapproved optional host or page exposure');
  const external=source?undefined:marketExternalConnectable(channel);
  if(!same(manifest.externally_connectable,external))throw new Error('Unapproved market external origin or build mode');
  if(external)fields.push('externally_connectable');
  if (!same(Object.keys(manifest).sort(), fields.sort())) throw new Error('Unexpected manifest entry/exposure');
}
const property = node => node?.type === 'MemberExpression' ? node.computed ? node.property.value : node.property.name : undefined;
const isMember = (node, object, name) => node?.type === 'MemberExpression' && node.object.type === 'Identifier' && node.object.name === object && property(node) === name && !node.computed;
function asyncConstructor(node) {
  const call = node?.object;
  return property(node) === 'constructor' && call?.type === 'CallExpression' && isMember(call.callee, 'Object', 'getPrototypeOf') &&
    call.arguments.length === 1 && call.arguments[0].type === 'FunctionExpression' && call.arguments[0].async &&
    call.arguments[0].params.length === 0 && call.arguments[0].body.body.length === 0;
}
function walk(node, visit, ancestors = []) {
  if (!node?.type) return;
  visit(node, ancestors);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) { for (const child of value) if (child?.type) walk(child, visit, [...ancestors, node]); }
    else if (value?.type) walk(value, visit, [...ancestors, node]);
  }
}
function safeFunctionReference(node, ancestors, file) {
  const parent = ancestors.at(-1), grandparent = ancestors.at(-2), call = ancestors.at(-3);
  if (node.name !== 'Function' || parent?.object !== node) return false;
  // Introspection of an existing function does not compile source.
  if (property(parent) === 'prototype' && property(grandparent) === 'toString' && grandparent.object === parent && !parent.computed && !grandparent.computed) return true;
  // Existing Worker binds the native Promise.then helper before user code runs.
  return file === CONTROL_WORKER && property(parent) === 'call' && property(grandparent) === 'bind' && !parent.computed && !grandparent.computed &&
    call?.type === 'CallExpression' && call.callee === grandparent && call.arguments.length === 1 &&
    property(call.arguments[0]) === 'then' && isMember(call.arguments[0].object, 'Promise', 'prototype');
}
function nonReference(node, parent) {
  return ((parent?.type === 'Property' || parent?.type === 'MethodDefinition' || parent?.type === 'PropertyDefinition') && parent.key === node && !parent.computed && !parent.shorthand);
}
function parseScript(text, file, sourceType) {
  try { return parse(text, {ecmaVersion: 'latest', sourceType}); }
  catch (error) { throw new Error(`Non-classic syntax in ${file}: ${error.message}`); }
}
function allowedSourceExport(node, file) {
  return file === 'scripting/sandbox/sandbox.js' && node.type === 'ExportNamedDeclaration' && !node.source &&
    node.declaration?.type === 'FunctionDeclaration' && node.declaration.id?.name === 'initSandbox' && node.specifiers.length === 0;
}
// Independently pinned framework sources are produced by the approved
// maintenance Vite build as '(function(){...})()', not WXT's 'var x=(...)()'.
// The caller MUST first verify exact byte size and SHA-256. Never use for
// user-authored scripts or arbitrary public resources.
function assertPinnedFrameworkIIFE(text,file){
  const ast=parseScript(text,file,'script');
  const expr=ast.body[0]?.expression;
  const fn=expr?.callee;
  if(ast.body.length!==1||ast.body[0]?.type!=='ExpressionStatement'||
    expr?.type!=='CallExpression'||expr.arguments.length!==0||
    fn?.type!=='FunctionExpression'||fn.id||fn.params.length||
    fn.async||fn.generator||!fn.body?.body?.length||
    fn.body.body[0]?.type!=='ExpressionStatement'||
    fn.body.body[0]?.expression?.type!=='Literal'||
    fn.body.body[0].expression.value!=='use strict')
    throw Error('Non-isolated pinned Page framework IIFE: '+file);
}
export function assertClassicIIFE(text, file) {
  const ast = parseScript(text,file,'script'), declaration=ast.body[0];
  // The official unchanged Papa Parse 5.7.0 release is a two-argument UMD
  // wrapper, NOT WXT's own var-assigned IIFE. Permit this exact single
  // published byte stream and audited bootstrap syntax only; all generic
  // packaged programs still require the original classic WXT IIFE contract.
  const papaRow=BUILTIN_CATALOG.libraries.papaParse;
  const papaCall=declaration?.expression;
  if(file===papaRow.output&&papaRow.version==='5.7.0'&&
    digest(Buffer.from(text,'utf8'))===papaRow.sha256&&
    ast.body.length===1&&declaration.type==='ExpressionStatement'&&
    papaCall?.type==='CallExpression'&&
    papaCall.callee?.type==='ArrowFunctionExpression'&&
    papaCall.callee.params.length===2&&!papaCall.callee.async&&
    papaCall.arguments.length===2&&papaCall.arguments[0]?.type==='ThisExpression'&&
    papaCall.arguments[1]?.type==='FunctionExpression'&&
    papaCall.arguments[1].params.length===0&&!papaCall.arguments[1].async)
    return;
  // WXT/Terser can emit a side-effect-only tool-shell as !function(){...}().
  // Accept ONLY that one fixed resource and ONLY this exact no-argument
  // synchronous IIFE. It is not a bypass for extra statements or dynamic JS.
  const unary=declaration?.type==='ExpressionStatement'?declaration.expression:null;
  const expressionIIFE=file==='ui/tool-shell.js'&&
    unary?.type==='UnaryExpression'&&unary.operator==='!'&&unary.prefix===true&&
    unary.argument?.type==='CallExpression'?unary.argument:null;
  if(expressionIIFE&&ast.body.length===1&&expressionIIFE.arguments.length===0&&
     expressionIIFE.callee?.type==='FunctionExpression'&&
     expressionIIFE.callee.params.length===0&&!expressionIIFE.callee.async&&
     !expressionIIFE.callee.generator)return;
  const call=declaration?.declarations?.[0]?.init;
  if(ast.body.length!==1||declaration?.type!=='VariableDeclaration'||declaration.kind!=='var'||
      declaration.declarations.length!==1||declaration.declarations[0].id.type!=='Identifier'||
      call?.type!=='CallExpression'||call.arguments.length||
      call.callee.type!=='FunctionExpression'||call.callee.params.length||
      call.callee.async||call.callee.generator)
    throw new Error(`Non-classic IIFE output in ${file}: top=${ast.body.length}, ${ast.body.map(node=>node.type).join(',')}, decl=${declaration?.kind}, init=${call?.type}, callee=${call?.callee?.type}, expr=${declaration?.expression?.type}, exprCallee=${declaration?.expression?.callee?.type}, unaryArg=${declaration?.expression?.argument?.type}, unaryCallee=${declaration?.expression?.argument?.callee?.type}`);
  // Named fixed IIFE globals must never pre-claim runtime-provided APIs.
  const bundleGlobal=declaration.declarations[0].id.name;
  if(['_', 'dayjs', 'OpenDeskLibs'].includes(bundleGlobal))
    throw new Error(`WXT bundle preclaims built-in API global: ${file} (${bundleGlobal})`);
}
// Narrow exception: only these seven reviewed, packaged classic resources may
// load synchronously at SW boot. Exact output filenames are checked against
// FIXED_OUTPUTS and covered by the release hash. Computed paths, remote code,
// additional arguments and non-SW importScripts remain forbidden.
const REVIEWED_SW_IMPORTS=Object.freeze([
  'sidebar-tools/preinstall-intent.js','agents/health-host.js',
  'marketplace/market-host.js',
  'cloud-control/cloud-host.js','native-agent/transport.js','knowledge/knowledge-host.js','time-review/time-review-host.js','platform/context-menus.js'
]);
if(REVIEWED_SW_IMPORTS.some(file=>!Object.values(FIXED_OUTPUTS).includes(file)))
  throw Error('Unregistered classic SW sidecar');
function approvedNativeImport(callee,call,file) {
  return file==='sw.js' && callee?.type==='Identifier' && callee.name==='importScripts' &&
    call?.type==='CallExpression' && call.callee===callee && call.arguments?.length===1 &&
    call.arguments[0]?.type==='Literal' && REVIEWED_SW_IMPORTS.includes(call.arguments[0].value);
}
const fingerprintBundle = BUILTIN_CATALOG.libraries.fingerprintjs.output;
const pageAgentBundle = 'agents/page-agent.js';

function inspectCwsCodeReadability(ast, file) {
  if (file === fingerprintBundle) {
    walk(ast, node => {
      if (node.type === 'Identifier' && ['atob', 'fromB64'].includes(node.name)) {
        throw Error(file + ' must use readable CSS literals for the FingerprintJS selector table');
      }
    });
  }

  if (file === pageAgentBundle) {
    const key = property => property.key?.name ?? property.key?.value;
    let hasReadableRules = false;
    walk(ast, node => {
      if (node.type !== 'ObjectExpression') return;
      const rules = node.properties.find(property => key(property) === '$defs')?.value;
      if (rules?.type !== 'ObjectExpression') return;
      const names = rules.properties.map(key);
      if (names.includes('Command') && names.includes('RulePlan')) hasReadableRules = true;
    });
    if (!hasReadableRules) throw Error(file + ' must expose the Command and RulePlan validation definitions as readable data');
  }
}

export function verifyCwsArchiveReadability(archive) {
  const files = [fingerprintBundle, pageAgentBundle];
  const failures = [];
  for (const file of files) {
    try {
      const text = execFileSync('unzip', ['-p', resolve(archive), file], {encoding:'utf8'});
      inspectCwsCodeReadability(parseScript(text, file, 'script'), file);
    } catch (error) {
      failures.push(error.message.trim());
    }
  }
  if (failures.length) throw Error(failures.join('\n'));
  return {status:'passed', check:'chrome-web-store-code-readability', files};
}

export function inspectScript(text, file, options = {}) {
  const ast = parseScript(text, file, options.sourceType || 'script');
  inspectCwsCodeReadability(ast, file);
  const scopes = new WeakMap(), declarations = [], bindings = new WeakMap();
  let scope = {parent: null, names: new Map(), kind: 'function'};
  // Resolve the approved captured constructor lexically; minified local names are not an allowlist.
  function index(node) {
    if (!node?.type) return;
    const previous = scope;
    if (/^(?:FunctionDeclaration|FunctionExpression|ArrowFunctionExpression|BlockStatement|CatchClause)$/.test(node.type)) {
      if (node.type === 'FunctionDeclaration' && node.id) scope.names.set(node.id.name, {node});
      scope = {parent: scope, names: new Map(), kind: node.type.includes('Function') ? 'function' : 'block'};
      function bindPattern(pattern) {
        if (pattern?.type === 'Identifier') scope.names.set(pattern.name, {node: pattern});
        else if (pattern?.type === 'ObjectPattern') for (const item of pattern.properties) bindPattern(item.type === 'RestElement' ? item.argument : item.value);
        else if (pattern?.type === 'ArrayPattern') for (const item of pattern.elements) bindPattern(item);
        else if (pattern?.type === 'AssignmentPattern') bindPattern(pattern.left);
        else if (pattern?.type === 'RestElement') bindPattern(pattern.argument);
      }
      for (const param of node.params || []) bindPattern(param);
      if (node.type === 'FunctionExpression' && node.id) scope.names.set(node.id.name, {node});
      if (node.type === 'CatchClause') bindPattern(node.param);
    }
    scopes.set(node, scope);
    if (node.type === 'VariableDeclaration') for (const d of node.declarations) if (d.id.type === 'Identifier') {
      let owner = scope; if (node.kind === 'var') while (owner.parent && owner.kind !== 'function') owner = owner.parent;
      const binding = {node: d, declaration: node, scope: owner}; owner.names.set(d.id.name, binding); bindings.set(d, binding); declarations.push(d);
    }
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) { for (const child of value) if (child?.type) index(child); }
      else if (value?.type) index(value);
    }
    scope = previous;
  }
  index(ast);
  const captures = declarations.filter(d => asyncConstructor(d.init));
  if (captures.length !== (file === CONTROL_WORKER ? 1 : 0)) throw new Error(`Unapproved dynamic execution boundary in ${file}`);
  const approved = captures[0], binding = approved && bindings.get(approved);
  // PapaParse 5.7.0's *unchanged* upstream MIT asset contains one
  // value.constructor === Date type check and four prototype constructor
  // assignments. The exact fixed raw-file identity is required; arbitrary
  // page scripts or changed upstream bytes never inherit this exception.
  const papaRow=BUILTIN_CATALOG.libraries.papaParse;
  const pinnedPapaParse=file===papaRow.output&&papaRow.version==='5.7.0'&&
    digest(Buffer.from(text,'utf8'))===papaRow.sha256;
  let uses = 0,appUses=0;
  const rejectedConstructors=[];
  function resolveBinding(node) { for (let s = scopes.get(node); s; s = s.parent) if (s.names.has(node.name)) return s.names.get(node.name); }
  walk(ast, (node, ancestors) => {
    const parent = ancestors.at(-1);
    if (node.type === 'ImportExpression' || node.type === 'ImportDeclaration' || (/^Export/.test(node.type) && !allowedSourceExport(node, file))) throw new Error(`Non-classic syntax in ${file}`);
    if (node.type === 'Identifier' && !nonReference(node, parent)) {
      if (['eval', 'Function', 'AsyncFunction', 'importScripts'].includes(node.name) && !safeFunctionReference(node, ancestors, file) && !approvedNativeImport(node,parent,file)) throw new Error(`Dynamic execution reference in ${file}: ${node.name} offset=${node.start} nearby=${JSON.stringify(text.slice(Math.max(0,node.start-100),node.end+100))}`);
      if (binding && resolveBinding(node) === binding && node !== approved.id) {
        if(parent?.type!=='NewExpression'||parent.callee!==node)throw new Error(`Unapproved dynamic constructor use in ${file}`);
        const controller=parent.arguments.length===7&&
          ['page','params','axiosx','AppStorage','AppLocal','storage'].every((name,index)=>parent.arguments[index]?.value===name)&&property(parent.arguments[6])==='body';
        const app=parent.arguments.length===2&&parent.arguments[0]?.value==='browser'&&property(parent.arguments[1])==='body';
        if(controller)uses++;else if(app)appUses++;else throw new Error(`Unapproved dynamic constructor use in ${file}`);
      }
    }
    if (node.type === 'MemberExpression' && ['eval', 'Function', 'AsyncFunction', 'importScripts'].includes(property(node))) throw new Error(`Dynamic execution in ${file}: ${property(node)}`);
    if (node.type === 'MemberExpression' && property(node) === 'constructor' && node !== approved?.init) {
      // The pinned crypto-js@4.2.0 CommonJS namespace bridge uses
      // Reflect.construct(Ctor, arguments, this.constructor) to preserve
      // new.target for wrapped constructor functions. This is not Function()
      // or code evaluation. Review ONLY this exact AST shape on the approved
      // dedicated Page package; all other constructor access is still denied.
      const reviewedCryptoJsNewTarget=file===BUILTIN_CATALOG.libraries.cryptoJs.output&&
        BUILTIN_CATALOG.libraries.cryptoJs.version==='4.2.0'&&
        node.computed===false&&node.object?.type==='ThisExpression'&&
        parent?.type==='CallExpression'&&parent.arguments?.length===3&&
        parent.arguments[2]===node&&parent.callee?.type==='MemberExpression'&&
        parent.callee.computed===false&&parent.callee.object?.type==='Identifier'&&
        parent.callee.object.name==='Reflect'&&parent.callee.property?.name==='construct';
      // In this exact pinned upstream artifact, these operations only test
      // Date identity or restore the constructor of freshly created prototypes.
      // They never call, return, or read a dynamic Function constructor.
      const reviewedPapaDateType=pinnedPapaParse&&node.computed===false&&
        node.object?.type==='Identifier'&&parent?.type==='BinaryExpression'&&
        parent.operator==='==='&&parent.left===node&&
        parent.right?.type==='Identifier'&&parent.right.name==='Date';
      const prototype=node.object;
      const reviewedPapaPrototype=pinnedPapaParse&&node.computed===false&&
        parent?.type==='AssignmentExpression'&&parent.operator==='='&&
        parent.left===node&&parent.right?.type==='Identifier'&&
        prototype?.type==='AssignmentExpression'&&prototype.operator==='='&&
        prototype.left?.type==='MemberExpression'&&
        prototype.left.object?.type==='Identifier'&&
        prototype.left.object.name===parent.right.name&&
        !prototype.left.computed&&property(prototype.left)==='prototype'&&
        prototype.right?.type==='CallExpression'&&
        isMember(prototype.right.callee,'Object','create')&&
        prototype.right.arguments.length===1&&
        prototype.right.arguments[0]?.type==='MemberExpression'&&
        !prototype.right.arguments[0].computed&&
        property(prototype.right.arguments[0])==='prototype';
      // React 19's compiled class helper restores a *newly allocated local*
      // component prototype: var instance=Component.prototype=new Parent;
      // instance.constructor=Component. This assignment is never a constructor
      // read/call, dynamic code execution, or general .constructor exemption.
      // Verify lexical ownership and that the assigned class matches the
      // exact prototype initialized on the preceding variable declaration.
      const foldedPrototype=node.object?.type==='AssignmentExpression'&&
        node.object.operator==='='&&node.object.left?.type==='Identifier'?
        node.object.right:null;
      const localPrototype=foldedPrototype||(node.object?.type==='Identifier'?
        resolveBinding(node.object)?.node?.init:null);
      const componentBinding=localPrototype?.left?.object?.type==='Identifier'?
        resolveBinding(localPrototype.left.object):null;
      const parentHelper=localPrototype?.right?.callee?.type==='Identifier'?
        resolveBinding(localPrototype.right.callee)?.node:null;
      // Terser folds the same restoration into
      // (local=Component.prototype=new Parent).constructor=Component.
      // Accept that shape only for the locked React build and a local empty
      // helper; it must not permit constructor reads or arbitrary allocation.
      const reviewedFold=!!foldedPrototype&&reviewedReact19Lock&&
        !!resolveBinding(node.object.left)&&
        parentHelper?.type==='FunctionDeclaration'&&
        parentHelper.params.length===0&&parentHelper.body.body.length===0;
      const reviewedReactPrototype=file==='ui/tool-shell.js'&&
        (!foldedPrototype||reviewedFold)&&
        node.computed===false&&parent?.type==='AssignmentExpression'&&
        parent.operator==='='&&parent.left===node&&parent.right?.type==='Identifier'&&
        localPrototype?.type==='AssignmentExpression'&&localPrototype.operator==='='&&
        localPrototype.left?.type==='MemberExpression'&&!localPrototype.left.computed&&
        property(localPrototype.left)==='prototype'&&
        localPrototype.left.object?.type==='Identifier'&&
        !!componentBinding&&componentBinding===resolveBinding(parent.right)&&
        localPrototype.right?.type==='NewExpression'&&
        localPrototype.right.callee?.type==='Identifier'&&
        localPrototype.right.arguments.length===0;
      // ReactDOM 19.2.0 tracks the value/checked field of DOM inputs by
      // inspecting a native prototype descriptor. This is read-only
      // introspection, NOT calling/retrieving a dynamic constructor. Require:
      // exact npm lock identity + fixed shell output + noncomputed AST chain
      // + direct built-in Object.getOwnPropertyDescriptor(first, field) call.
      // Both object and field must be lexical parameters of this function;
      // a shadowed Object, computed property, returned constructor, call,
      // or another output does not qualify.
      const descriptorCall=ancestors.at(-2);
      const trackerFn=[...ancestors].reverse().find(x=>
        ['FunctionExpression','FunctionDeclaration','ArrowFunctionExpression'].includes(x.type));
      const trackedField=descriptorCall?.arguments?.[1];
      const reviewedReactInputTracker=reviewedReact19Lock&&file==='ui/tool-shell.js'&&
        node.computed===false&&node.object?.type==='Identifier'&&
        parent?.type==='MemberExpression'&&parent.object===node&&
        parent.computed===false&&property(parent)==='prototype'&&
        descriptorCall?.type==='CallExpression'&&
        descriptorCall.optional!==true&&
        isMember(descriptorCall.callee,'Object','getOwnPropertyDescriptor')&&
        !resolveBinding(descriptorCall.callee.object)&&
        descriptorCall.arguments.length===2&&descriptorCall.arguments[0]===parent&&
        trackedField?.type==='Identifier'&&
        trackerFn?.params?.[0]?.type==='Identifier'&&
        trackerFn.params[0].name===node.object.name&&
        trackerFn.params[1]?.type==='Identifier'&&
        trackerFn.params[1].name===trackedField.name&&
        node.object.name!==trackedField.name;
      if(!reviewedCryptoJsNewTarget&&!reviewedPapaDateType&&!reviewedPapaPrototype&&
         !reviewedReactPrototype&&!reviewedReactInputTracker)
        rejectedConstructors.push({offset:node.start,nearby:text.slice(Math.max(0,node.start-80),node.end+90)});

    }
    if (['CallExpression', 'NewExpression'].includes(node.type) && node.callee.type === 'Identifier' && ['eval', 'Function', 'AsyncFunction', 'importScripts'].includes(node.callee.name) && !approvedNativeImport(node.callee,node,file)) throw new Error(`Dynamic execution in ${file}: ${node.callee.name}`);
  });
  // Audit the entire output before failing so a new React bundle exposes
  // ALL unreviewed constructor shapes in one CI run, not one whitelist at a time.
  if(rejectedConstructors.length)
    throw new Error(`Unapproved dynamic constructor reference in ${file}: count=${rejectedConstructors.length} examples=${JSON.stringify(rejectedConstructors.slice(0,20))}`);
  if (binding && (uses !== 1 || appUses !== 1)) throw new Error(`Expected one Controller and one app-service constructor use in ${file}`);
  if (/__webpack_require__\.e\s*\(|https?:\/\/[^\s'"]+\.js(?:[?#][^\s'"]*)?(?=['"\s]|$)|\brequire\(['"](?:node:|fs|net|http)/.test(text)) throw new Error(`Remote/lazy/runtime-host execution in ${file}`);
  return {approvedAsyncBodyConstructors: uses+appUses};
}
function inspectReactMountHTML(text, file, rootId) {
  // Use the existing HTML parser so comments, entities and inert template
  // contents cannot masquerade as (or hide) an additional mount point.
  const $ = load(text), roots = $('[id="' + rootId + '"]'), mount = roots[0];
  const inert = node => node.type === 'comment' || node.type === 'text' && !node.data.trim();
  const body = $('body')[0];
  if (roots.length !== 1 || mount.name !== 'div' || mount.parent !== body ||
    !$(mount).contents().toArray().every(inert) ||
    !$('body').contents().toArray().every(node => inert(node) || node === mount || ['script', 'link'].includes(node.name)) ||
    !$('head').contents().toArray().every(node => inert(node) || ['meta', 'title', 'script', 'link'].includes(node.name)))
    throw Error(`${file} must ship one empty React root without static business DOM`);
}

export async function inspectHTML(root, file) {
  const text = await readFile(join(root, file), 'utf8'), references = [], policies = [], navigation = [];
  if (/\son[a-z]+\s*=|<script\b(?![^>]*\bsrc\s*=)[^>]*>|(?:src|href)\s*=\s*['"](?:https?:|\/\/|data:|javascript:)/i.test(text)) throw new Error(`Unsafe HTML resources in ${file}`);
  for (const match of text.matchAll(/<([a-z][a-z0-9-]*)\b([^>]*)>/gi)) {
    const tag = match[1].toLowerCase(), attributes = new Map();
    if (['base', 'iframe', 'object', 'embed'].includes(tag)) throw new Error(`Unsafe HTML element in ${file}: ${tag}`);
    let tail = match[2];
    while (tail.trim()) {
      const attr = /^\s+([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/.exec(tail);
      if (!attr) throw new Error(`Unsafe HTML attributes in ${file}`);
      const key = attr[1].toLowerCase(), value = attr[2] ?? attr[3] ?? attr[4] ?? '';
      if (attributes.has(key) || /^on/.test(key) || ['srcdoc', 'srcset', 'style', 'action', 'formaction'].includes(key)) throw new Error(`Unsafe HTML attribute in ${file}: ${key}`);
      attributes.set(key, value); tail = tail.slice(attr[0].length);
      if (['src', 'href', 'poster', 'data'].includes(key)) {
        if (tag === 'a' && key === 'href' && attr[4] === undefined &&
          HTML_NAVIGATION_REFERENCES[file]?.includes(value)) {
          const target = resolve(root, dirname(file), value.split('#')[0] || basename(file));
          if (!target.startsWith(root + '/') || !(await stat(target)).isFile()) throw new Error(`Missing/escaped navigation in ${file}: ${value}`);
          navigation.push(value);
          continue;
        }
        if (tag === 'a' && key === 'href') throw new Error(`Unsafe HTML navigation in ${file}: ${value}`);
        if (attr[4] !== undefined || !value || /[&%\\?#:]|^\//.test(value)) throw new Error(`Unsafe HTML resources in ${file}: ${value}`);
        const target = resolve(root, dirname(file), value);
        if (!target.startsWith(root + '/') || !(await stat(target)).isFile()) throw new Error(`Missing/escaped resource in ${file}: ${value}`);
        references.push(value);
      }
    }
    if (tag === 'meta' && attributes.get('http-equiv')?.toLowerCase() === 'content-security-policy') policies.push(attributes.get('content'));
    if (tag === 'script' && (attributes.size !== 1 || !attributes.has('src') || !attributes.get('src').endsWith('.js'))) throw new Error(`Unsafe HTML script in ${file}`);
    if (tag === 'a') {
      if (attributes.size !== 3 || !HTML_NAVIGATION_REFERENCES[file]?.includes(attributes.get('href')) ||
        attributes.get('target') !== '_blank' || attributes.get('rel') !== 'noopener') throw new Error(`Unsafe HTML navigation in ${file}`);
    } else if (attributes.has('href') && (tag !== 'link' || attributes.get('rel') !== 'stylesheet' || !attributes.get('href').endsWith('.css'))) throw new Error(`Unsafe HTML stylesheet in ${file}`);
    if (attributes.has('src') && tag !== 'script') throw new Error(`Unsafe HTML resource consumer in ${file}`);
  }
  for (const match of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) if (match[1].trim()) throw new Error(`Unsafe HTML inline script in ${file}`);
  if (!same(references, HTML_REFERENCES[file])) throw new Error(`Unapproved HTML resource references in ${file}`);
  if (!same(navigation, HTML_NAVIGATION_REFERENCES[file] || [])) throw new Error(`Unapproved HTML navigation references in ${file}`);
  if (!same(policies, file === SANDBOX_HTML ? [SANDBOX_META_CSP] : file === TOOL_SANDBOX_HTML ? [TOOL_SANDBOX_META_CSP] : (file === SIDEPANEL_DOCUMENT_PATH || file === APP_DOCUMENT_PATH || file === 'cloud-control/runner.html') ? [TOOL_HOST_META_CSP] : file === 'native-agent/workspace.html' ? [WORKSPACE_HOST_META_CSP] : file === 'network-request.html' ? [NETWORK_REQUEST_META_CSP] : file === 'native-agent/http-relay.html' ? [HTTP_RELAY_META_CSP] : [])) throw new Error(`Unexpected HTML CSP in ${file}`);
  if (file === SIDEPANEL_DOCUMENT_PATH || file === APP_DOCUMENT_PATH) inspectReactMountHTML(text, file, 'opendesk-react-app');
  if (file === 'native-agent/workspace.html') inspectReactMountHTML(text, file, 'workspace-root');
}
export async function verifyPackage(directory, {mode: requestedMode, baselineArchive} = {}) {
  const root = resolve(directory);
  const expectedMode=requestedMode??(['production','development'].includes(basename(root))?basename(root):undefined);
  if(expectedMode!==undefined&&!['production','development'].includes(expectedMode))throw new Error('Invalid package mode');
  const files = await filesAt(root);
  // Chrome Web Store treats nested manifest.json files as extra extensions.
  // Check independently of the allowed resource set so catalog changes cannot
  // accidentally admit another manifest into build or pack.
  const manifests=files.filter(path=>basename(path).toLowerCase()==='manifest.json');
  if(!same(manifests,['manifest.json']))
    throw new Error('Expected exactly one root manifest.json; found: '+manifests.join(', '));
  const edition=readEditionRecord(await readFile(join(root,BROWSER_EDITION_RECORD),'utf8'));
  for (const file of required) if (!files.includes(file)) throw new Error(`Missing required resource: ${file}`);
  const js = files.filter(path => path.endsWith('.js'));
  if (!same(js, expectedJS)) throw new Error(`Unexpected JS/chunks: ${js}`);
  const allowed = [...required, ...generatedJS.map(path => `${path}.map`)];
  const unexpectedFiles = files.filter(path => !allowed.includes(path));
  if (unexpectedFiles.length) throw new Error('Unexpected packaged asset: ' + unexpectedFiles.join(', '));
  await verifyPackagedTaskResources(root);
  const mapFiles = files.filter(path => path.endsWith('.map'));
  if (mapFiles.length && mapFiles.length !== generatedJS.length) throw new Error('Incomplete source map asset set');
  const mode=mapFiles.length?'development':'production';
  if(expectedMode!==undefined&&mode!==expectedMode)
    throw new Error(`Package mode mismatch: expected ${expectedMode}, found ${mode} source map policy`);
  const marketChannel=resolvePackagedMarketChannel({mode});
  const actualChannel=JSON.parse(await readFile(join(root,MARKET_CHANNEL_PATH),'utf8'));
  if(!same(actualChannel,marketChannel))throw Error('Packaged market channel differs from reviewed build configuration');
  const manifest = JSON.parse(await readFile(join(root, 'manifest.json'), 'utf8')); verifyManifest(manifest,{mode,edition,channel:marketChannel});
  if(mode==='production'){
    if(!actualChannel.enabled||actualChannel.discovery!=='runtime-v1')
      throw new Error('Production GrayDove must enable runtime marketplace discovery');
    verifyDiscoveryRelay(manifest,actualChannel,await readFile(join(root,'agents/page-relay.js'),'utf8'));
    if(!(await readFile(join(root,'marketplace/market-host.js'),'utf8')).includes('INSTALL_BUNDLED_APP'))
      throw new Error('Production GrayDove lacks the marketplace quick-install handler');
  }
  await verifyExtensionLocales(root);
  const boundaries = [];
  for (const file of js) {
    const bytes = await readFile(join(root, file));
    const vendor = Object.values(PINNED_USER_SCRIPT_LIBRARIES).find(row => row.output === file);
    const rawBootstrap=file===BUILTIN_CATALOG.bootstrap;
    const framework=Object.values(PAGE_FRAMEWORK_RUNTIMES).find(row=>row.output===file);
    const compilerResource=PAGE_BROWSER_PRIVATE_FILES.find(row=>row.output===file);
    const budget=vendor?RESOURCE_LIMITS.vendorBytes:framework?PAGE_FRAMEWORK_RESOURCE_LIMIT:compilerResource?PAGE_BROWSER_COMPILER_RESOURCE_LIMIT:entryByteBudget(file,mode);
    if(bytes.length>budget)throw new Error(`Packaged JS exceeds byte budget: ${file} (${bytes.length} > ${budget})`);
    if(compilerResource){
      // Exact source byte identity is mandatory. The trusted classic Worker is
      // the only approved importScripts consumer; all imported URLs are local
      // resources from the same immutable private package. Never allow
      // arbitrary user JS to acquire this exemption.
      if(bytes.length!==compilerResource.bytes||digest(bytes)!==compilerResource.sha256||
         files.includes(file+'.map'))throw Error('Browser compiler asset hash/byte mismatch: '+file);
      const code=bytes.toString('utf8');
      if(file==='ui/page-component-compiler-worker.js'){
        if(!code.includes("importScripts('../libs/page-frameworks/babel-7.29.9.min.js')")||
           !code.includes("import('../libs/page-frameworks/page-component-linker-r243.mjs')")||
            !code.includes("import('../libs/page-frameworks/controller-esm-linker-r4.mjs')")||
           !code.includes("import('../libs/page-frameworks/vue-sfc-transform-r243.mjs')"))
          throw Error('Browser compiler Worker only accepts fixed packaged imports');
      }else if(file==='ui/static-esm-compiler-worker.js'){
        if(!code.includes("importScripts('../libs/page-frameworks/babel-7.29.9.min.js')")||
           !code.includes("import('./static-esm-linker.mjs')"))
          throw Error('Static ESM compiler Worker only accepts fixed packaged imports');
      }else if(/\b(?:eval|new\s+Function|AsyncFunction|importScripts)\s*\(/.test(code)
        &&file!==PAGE_BROWSER_COMPILER.output)
        throw Error('Dynamic execution forbidden in fixed compiler source: '+file);
      continue;
    }
    if(vendor||rawBootstrap||framework) {
      if((vendor&&bytes.length!==vendor.bytes)||(framework&&bytes.length!==framework.bytes)||
          digest(bytes)!==(vendor?.sha256||framework?.sha256||BUILTIN_CATALOG.bootstrapSha256)||
          files.includes(file+'.map'))throw new Error('Pinned raw JS asset mismatch: '+file);
      // jQuery retains its audited legacy UMD format. New classic JS must
      // satisfy the fixed AST policy, despite bypassing Vite conversion.
      if(framework){
        // The SHA-256/size check above pins the entire reviewable React/Vue
        // vendor IIFE. ReactDOM legitimately reads/writes .constructor for
        // component prototypes and native event recreation; keep the stricter
        // generic user-code analyzer intact rather than allow this globally.
        // This exceptional path is ONLY for exact bytes listed in the fixed
        // framework contract, never user source, generated chunks or CDN code.
        const reviewed=bytes.toString('utf8');
        if(/\b(?:eval|Function|AsyncFunction|importScripts)\s*\(|\bimport\s*\(/.test(reviewed))
          throw Error('Dynamic execution forbidden in pinned Page framework: '+file);
        assertPinnedFrameworkIIFE(reviewed,file);
      }else if(file!==BUILTIN_CATALOG.libraries.jquery.output) {
        inspectScript(bytes.toString('utf8'),file);
        assertClassicIIFE(bytes.toString('utf8'),file);
      }
      continue;
    }
    const text = bytes.toString('utf8');
    const inspection = inspectScript(text, file);
    assertClassicIIFE(text, file);
    if (inspection.approvedAsyncBodyConstructors) boundaries.push({file, ...inspection, execution: 'Host fetches fixed bytes; Blob classic Worker only inside opaque sandbox'});
    const maps = [...text.matchAll(/\/\/# sourceMappingURL=(.+)/g)];
    if (maps.length !== (mapFiles.length ? 1 : 0) || maps.some(m => m[1].trim() !== file.split('/').at(-1) + '.map' || !files.includes(file + '.map'))) throw new Error(`Unsafe/missing source map in ${file}`);
  }
  // Browser-only ESM modules are private extension resources, not runtime
  // dynamically generated JS entries. Validate all bytes and MIME-ready paths.
  for(const row of browserCompilerESM){
    const bytes=await readFile(join(root,row.output));
    if(bytes.length!==row.bytes||bytes.length>PAGE_BROWSER_COMPILER_RESOURCE_LIMIT||
       digest(bytes)!==row.sha256)throw Error('Browser compiler ESM resource drift: '+row.output);
    const code=bytes.toString('utf8');
    parse(code,{ecmaVersion:'latest',sourceType:'module'});
  }
  const babelLicense=await readFile(join(root,PAGE_BROWSER_COMPILER.licensePath));
  if(digest(babelLicense)!==PAGE_BROWSER_COMPILER.licenseSha256)
    throw Error('Browser compiler license mismatch');
  for (const file of Object.keys(HTML_REFERENCES)) await inspectHTML(root, file);
  // Workspace's public HTML is only the React mount point. Business DOM and SVG
  // controls must come from its matching, fixed compiled settings.js entry.
  const explorerJS=await readFile(join(root,'native-agent/settings.js'),'utf8');
  if(!['workspace-root','file-workspace','workspace-locale','file-editor','adopt-edit',
    'svg-r3','local-svg','data-variant','folder-open','tree-caret','file-icon'].every(value=>explorerJS.includes(value)))
    throw Error('Workspace React runtime is stale: packaged settings.js lacks full Workspace components');
  for(const cssPath of ['ui/design-tokens.css','ui/design-system.css','ui/tool-shell.css',TRUSTED_AI_PROXY_STYLE,'ui/extension-center.css','ui/time-review.css','ui/cloud-hosting.css','ui/cloud-control-console.css','native-agent/settings.css','native-agent/workspace.css','stay-focus/blocked.css','managed-site/blocked.css']) {
    const css = await readFile(join(root,cssPath),'utf8');
    if(cssPath==='ui/tool-shell.css') {
      const expected=trustedToolShellStyle();
      if(css!==expected)throw Error('Trusted Bookmark stylesheet differs from reviewed source');
    }
    if(cssPath===TRUSTED_AI_PROXY_STYLE && css!==trustedAIProxyStyle())
      throw Error('Trusted AI Proxy stylesheet differs from reviewed source');
    if(/@(?:import|source|apply|tailwind|config|plugin)\b|url\s*\(|expression\s*\(/i.test(css)) throw new Error('Unsafe CSS resources in '+cssPath);
    if(cssPath==='native-agent/workspace.css')inspectWorkspaceStyle(css);
    if(cssPath==='ui/design-tokens.css' && (!css.includes('--od-brand:#365eda') || /\b(?:html|body)\s*\{|\*\s*\{/.test(css))) throw new Error('R23 tokens must remain page-agnostic');
  }
  // Compare against the trusted projects, not merely a mutually consistent
  // but tampered pair of release catalog + payload.
  const official=await createOfficialToolResources();
  for(const [path,expected] of official.resources){
    const actual=await readFile(join(root,path));
    if(!actual.equals(expected))throw new Error('Official release differs from trusted source: '+path);
  }
  const officialTools=mode==='production'?await officialToolVersionReport(official):undefined;
  const officialPages=await createOfficialPageResources();
  for(const [path,expected] of officialPages.resources){
    const actual=await readFile(join(root,path));
    if(!actual.equals(expected))throw new Error('Official Page release differs from reviewed source: '+path);
  }
  for (const [file, expected] of Object.entries(FIXED_ASSETS)) {
    const bytes = await readFile(join(root, file));
    if (bytes.length !== expected.bytes || digest(bytes) !== expected.sha256) throw new Error(`Asset integrity mismatch in ${file}`);
  }
  for (const file of files.filter(path => path.endsWith('.map'))) {
    const map = JSON.parse(await readFile(join(root, file), 'utf8'));
    if (map.version !== 3 || !Array.isArray(map.sources) || !Array.isArray(map.sourcesContent)) throw new Error(`Invalid source map: ${file}`);
  }
  const sdkResources = await verifySdkResourceManifest(root);
  const builtinResources = await verifyBuiltinResourceManifest(root);
  const builtinUpgrade = await verifyPackageBuiltinUpgrade(root, {
    baselineArchive: baselineArchive ?? (process.env.OPENDESK_UPGRADE_BASELINE_ZIP || undefined),
  });
  return {status: 'passed', mode, edition, manifestVersion: 3, classicEntries: js, htmlChecked: Object.keys(HTML_REFERENCES), assetsChecked: [...Object.keys(FIXED_ASSETS), SDK_RESOURCE_MANIFEST,BUILTIN_RESOURCE_MANIFEST], sdkResources,builtinResources,builtinUpgrade,officialTools,
    sdkEntries: {MAIN: 'framework/sdk-main.js', ISOLATED: 'agents/page-relay.js'}, privilegedDynamicExecutionFound: false,
    approvedDynamicExecution: boundaries, sandbox: {pages: [SANDBOX_HTML, TOOL_SANDBOX_HTML], csp: SANDBOX_CSP}, ...await packageFingerprint(root)};
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  if (args[0] === '--host-capabilities') {
    console.log(JSON.stringify(await verifyReleaseHostCapabilities(hostCapabilityArguments(args))));
  } else if (args[0] === '--cws-readability') {
    if (!args[1]) throw Error('Usage: npm run cws:readability -- <extension.zip>');
    console.log(JSON.stringify(verifyCwsArchiveReadability(args[1])));
  } else {
    let target, mode, baselineArchive;
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--baseline') {
        baselineArchive = args[++i];
        if (!baselineArchive) throw new Error('Usage: node scripts/verify-package.mjs <dir> [mode] [--baseline <archive.zip>]');
      } else if (!target) target = args[i];
      else if (!mode) mode = args[i];
      else throw new Error(`Unexpected verify-package argument: ${args[i]}`);
    }
    console.log(JSON.stringify(await verifyPackage(target || 'dist/production', {mode, baselineArchive})));
  }
}
