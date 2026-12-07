import {preparePublic} from './prepare-public.mjs';
import {buildAdblockReact} from './build-adblock-react.mjs';
import {buildCookieEditorReactIfOfficial} from './build-cookie-editor-react.mjs';
import {officialToolInputs} from './build-official-tools.mjs';
import {officialPageInputs} from './build-official-pages.mjs';
import {acquireDevelopmentLock} from './development-lock.mjs';
import {prepare,build} from 'wxt';
import {build as buildVite} from 'vite';
import {mkdir, readFile, writeFile, rm, mkdtemp} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {resolve} from 'node:path';
import {collectBundleEvidence,recordBuildFailure,TRUSTED_AI_PROXY_STYLE_INPUTS} from './bundle-provenance.mjs';
import {verifyReadingTocTrustedLocales} from './generate-reading-toc-locales.mjs';
import {PACKAGE_ENTRIES} from './build-contract.mjs';
import {resolveBrowserEdition,editionOutputName} from './browser-editions-r245.mjs';
import {summarizePackageResources} from './audit-fixed-entries.mjs';
import {verifyPackage, filesAt, createSdkResourceManifest, SDK_RESOURCE_MANIFEST,
  createBuiltinResourceManifest, BUILTIN_RESOURCE_MANIFEST} from './verify-package.mjs';
const mode = process.argv[2] || 'production';
if (!['production', 'development'].includes(mode)) throw new Error('Invalid build mode');
const edition=resolveBrowserEdition(),outputLabel=editionOutputName(mode,edition);
async function sourceInputs() {
  const paths = [...await officialToolInputs(), ...await officialPageInputs(), ...(await filesAt('src')).map(path => `src/${path}`), ...(await filesAt('scripts')).map(path => `scripts/${path}`), 'manifest.json', 'wxt.config.mjs', 'package.json', 'package-lock.json', 'docs/contracts/licenses/todo-user-vue-MIT.txt', 'docs/contracts/licenses/shared-ui-third-party-notices.txt',
    ...(await filesAt('projects/markdown-viewer/src')).map(path => 'projects/markdown-viewer/src/'+path),
    ...TRUSTED_AI_PROXY_STYLE_INPUTS,'projects/ai-proxy/trusted/source-lock.json','projects/ai-proxy/trusted/Surface.jsx'];
  return Promise.all([...new Set(paths)].sort().map(async path => { const bytes = await readFile(path); return {path, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')}; }));
}
const releaseOutput=await acquireDevelopmentLock('build');
const evidence = process.env.OPENDESK_BUILD_EVIDENCE_DIR || 'docs/framework/evidence/wxt/builds';
const attemptId=randomUUID();
let moduleEvidence,inputsBefore;
try {
await mkdir(evidence,{recursive:true});
await writeFile(`${evidence}/build-${outputLabel}-latest.json`,JSON.stringify({status:'in_progress',mode,attemptId,startedAt:new Date().toISOString()})+'\n');
await verifyReadingTocTrustedLocales();
// Compile React tools that still belong to the Browser build. Stay Focus
// is now consumed only as an independently built, reviewed package asset.
await buildAdblockReact({log:false});
await buildCookieEditorReactIfOfficial({log:false});
// AI VIP Share is a compiled official React tool. Build source-bound JS/CSS
// before officialToolInputs reads the verified compiled artifacts.
await buildVite({configFile:resolve('projects/ai-vip-share/vite.config.mjs'),
  logLevel:'warn',clearScreen:false});
inputsBefore = await sourceInputs();
process.env.OPENDESK_BUILD_MODE=mode;
await preparePublic();
moduleEvidence = await mkdtemp(resolve('.wxt/module-evidence-'));
process.env.OPENDESK_BUILD_MODE=mode;process.env.OPENDESK_MODULE_EVIDENCE_DIR=moduleEvidence;
// Keep the actual writer in the process owning the output guard, including
// abrupt parent termination: no orphaned WXT subprocess can keep writing.
await prepare({mode,browser:'chrome',manifestVersion:3});
await build({mode,browser:'chrome',manifestVersion:3});
const inputsAfter = await sourceInputs();
const sourceDriftDuringBuild = inputsBefore.filter((input, index) => JSON.stringify(input) !== JSON.stringify(inputsAfter[index]));
if (inputsBefore.length !== inputsAfter.length || sourceDriftDuringBuild.length) throw new Error('Build inputs changed during WXT build; rebuild current candidate');
const outputRoot = resolve('dist', outputLabel);
// Hash the actual WXT output, never source files or a previous package receipt.
await writeFile(resolve(outputRoot, SDK_RESOURCE_MANIFEST), JSON.stringify(await createSdkResourceManifest(outputRoot), null, 2) + '\n');
await writeFile(resolve(outputRoot, BUILTIN_RESOURCE_MANIFEST),
  JSON.stringify(await createBuiltinResourceManifest(outputRoot),null,2)+'\n');
const report = await verifyPackage(outputRoot,{mode});
const bundleModules = await collectBundleEvidence(moduleEvidence, Object.keys(PACKAGE_ENTRIES).map(name => name + '.js'), report.files);
const sizeReport=summarizePackageResources({mode,status:'passed',bundleModules,report},
  Object.fromEntries(report.files.map(({path,...row})=>[path,row])));
await writeFile(`${evidence}/build-${outputLabel}.json`, JSON.stringify({mode, attemptId, builder: 'WXT0.21.4/Vite7.3.6/Rollup', status: 'passed', cwd: process.cwd(), sourceInputs: inputsBefore, sourceDriftDuringBuild, bundleModules, sizeReport, report}, null, 2) + '\n');
await writeFile(`${evidence}/build-${outputLabel}-latest.json`,JSON.stringify({status:'passed',mode,attemptId,receipt:`build-${outputLabel}.json`,packageHash:report.packageHash})+'\n');
console.log(JSON.stringify({mode, edition, builder: 'wxt', status: 'passed', packageHash: report.packageHash, assets: report.files.length}));
for(const tool of report.officialTools??[]){
  if(tool.sourceVersion!==tool.bundledVersion)
    console.warn(`OFFICIAL_TOOL_SOURCE_DIFFERS ${tool.id}: source=${tool.sourceVersion}, bundled=${tool.bundledVersion} (${tool.input})`);
}
for(const row of sizeReport.resources.filter(row=>['critical','watch'].includes(row.risk)))
  console.warn(`BUILD_SIZE_${row.risk.toUpperCase()} ${row.path}: ${row.bytes}/${row.budgetBytes}; remaining=${row.remainingBytes}`);
for(const path of sizeReport.reviewRequired){
  const row=sizeReport.entries.find(item=>item.path===path);
  console.warn(`BUILD_SIZE_REVIEW ${path}: ${row.bytes} B >= soft review ${row.reviewThresholdBytes} B; hard gate ${row.budgetBytes} B`);
}
} catch(error) {
  try {
    const diagnostic=await recordBuildFailure({directory:moduleEvidence,evidence,mode,attemptId,error,sourceInputs:inputsBefore});
    console.error('FAILED_BUILD_DIAGNOSTIC='+diagnostic);
  } catch(diagnosticError) {console.error('Failed to preserve build diagnostics:',diagnosticError.message);}
  throw error;
} finally {
  try {if(moduleEvidence)await rm(moduleEvidence, {recursive: true, force: true});}
  finally {await releaseOutput();}
}
