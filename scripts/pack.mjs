import {execFileSync} from 'node:child_process';
import {mkdir, mkdtemp, rename, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {verifyCwsArchiveReadability, verifyPackage} from './verify-package.mjs';
import {assertFingerprintJsResources, inventory, zipTool} from './pack-archive.mjs';
import {resolveBrowserEdition, editionOutputName} from './browser-editions-r245.mjs';
import {BUILTIN_CATALOG} from '../src/libs/catalog.js';

const mode = process.argv[2] || 'production';
if (!['production', 'development'].includes(mode)) throw new Error('Invalid mode');
const edition = resolveBrowserEdition();
const label = editionOutputName(mode, edition);
const dist = join('dist', label);
const baselineArchive = process.env.OPENDESK_UPGRADE_BASELINE_ZIP || undefined;
const report = await verifyPackage(dist, {mode, baselineArchive});
if (report.edition !== edition) throw new Error('Requested edition differs from package identity');
const outputDir = process.env.OPENDESK_PACKAGE_OUTPUT_DIR || 'artifacts';
const evidenceDir = process.env.OPENDESK_PACKAGE_EVIDENCE_DIR || 'docs/framework/evidence/wxt/packages';
await mkdir(outputDir, {recursive: true});
const zipName = 'opendesk-browser-' + label + '.zip';
const staging = await mkdtemp(join(outputDir, '.pack-'));
try {
  const archive = join(staging, zipName);
  // Validate the completed ZIP before promoting these exact bytes or writing a pass receipt.
  execFileSync('python3', [zipTool, dist, archive], {stdio: 'inherit'});
  verifyCwsArchiveReadability(archive);
  const zip = inventory(archive);
  const fingerprintjs = assertFingerprintJsResources(zip.files, zip.builtinResources, BUILTIN_CATALOG.libraries.fingerprintjs);
  const files = JSON.stringify(zip.files);
  const packageHash = createHash('sha256').update(files).digest('hex');
  if (files !== JSON.stringify(report.files) || packageHash !== report.packageHash ||
      JSON.stringify(zip.builtinResources) !== JSON.stringify(report.builtinResources)) {
    throw new Error('Final ZIP bytes or built-in resource manifest differ from the verified package');
  }
  const receipt = {status: 'passed', mode, edition, packageHash, zipSha256: zip.zipSha256, bytes: zip.bytes, fingerprintjs, builtinUpgrade: report.builtinUpgrade};
  const packName = 'pack-' + label + '.json';
  await mkdir(evidenceDir, {recursive: true});
  const evidenceStaging = await mkdtemp(join(evidenceDir, '.pack-'));
  try {
    await writeFile(join(evidenceStaging, packName), JSON.stringify(receipt, null, 2) + '\n');
    await rename(archive, join(outputDir, zipName));
    await rename(join(evidenceStaging, packName), join(evidenceDir, packName));
  } finally {
    await rm(evidenceStaging, {recursive: true, force: true});
  }
  console.log(JSON.stringify(receipt));
} finally {
  await rm(staging, {recursive: true, force: true});
}
