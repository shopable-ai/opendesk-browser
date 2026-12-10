import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {assertFingerprintJsResources, inventory, zipTool} from './pack-archive.mjs';
import {parseArgs} from 'node:util';
import {createRequire} from 'node:module';
import {relative} from 'node:path';
import {verifyReleaseHostCapabilities} from './verify-release-host-capabilities.mjs';

const {parse} = createRequire(import.meta.url)('acorn');
export const requiredHostsPath = 'docs/release/greydove/required-host-capabilities.json';
// Fixed offline verifier closure, including the package normalizer's lazy local
// imports. This is release tooling identity, not another runtime registry.
export const hostGateSources = Object.freeze([
  'scripts/verify-release-host-capabilities.mjs', 'scripts/pack-archive.mjs',
  'src/framework/sdk/browser-direct.generated.js', 'src/libs/runtime-contract.js',
  'src/platform/host/managed-site-runtime-contract.js', 'src/platform/local-project-site-scope.js',
  'src/platform/protocol.js', 'src/platform/schema.js', 'src/platform/source-budgets.js',
  'src/platform/tasks/app-controller-contract.js', 'src/platform/tasks/contract.js',
  'src/platform/tasks/delegation-contract.js', 'src/platform/tasks/params-v2.js',
  'src/scripting/source-trivia.js', 'src/scripting/user-scripts/dependency-manifest.js',
  'src/scripting/user-scripts/dependency-metadata.js', 'src/scripting/user-scripts/page-bundle.js',
  'src/scripting/user-scripts/page-frame-resources.js', 'src/scripting/user-scripts/page-install-package.js',
  'src/scripting/user-scripts/page-program-rules.js', 'src/scripting/user-scripts/page-task-contract.js',
  'src/scripting/user-scripts/remote-esm-contract.js', 'src/ui/app-localization.js',
  'src/ui/esm-source-detector.js', 'src/ui/sidebar-tools/background-policy.js',
  'src/ui/sidebar-tools/limits.js', 'src/ui/sidebar-tools/localization.js', 'src/ui/sidebar-tools/package.js',
]);

const project = 'shopable-ai/opendesk-browser';
const upstreams = new Set([
  'git@github.com:' + project + '.git', 'ssh://git@github.com/' + project + '.git',
  'https://github.com/' + project + '.git', 'https://github.com/' + project,
]);
const zipName = 'opendesk-browser-production.zip';
const receiptName = 'cws-release.json';
const buildName = 'build-production.json';
const packName = 'pack-production.json';
const schema = 'opendesk.cws-release.v1';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const same = (left, right) => JSON.stringify(left) === JSON.stringify(right);
const launcher = fileURLToPath(import.meta.url);
const archiveVerifier = fileURLToPath(new URL('./pack-archive.mjs', import.meta.url));

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

function capture(command, args, cwd) {
  return execFileSync(command, args, {cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024});
}

function git(cwd, ...args) {
  return capture('git', args, cwd).trim();
}

async function readJson(path) {
  const raw = await readFile(path);
  return {data: JSON.parse(raw), sha256: sha(raw)};
}

function canonicalOrder(value) {
  if (Array.isArray(value)) return value.map(canonicalOrder);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, canonicalOrder(value[key])]));
  }
  return value;
}

function scopeOf(zip) {
  const {version, version_name, ...manifest} = zip.manifest;
  const value = canonicalOrder({manifest, edition: zip.edition, marketChannel: zip.marketChannel,
    paths: zip.files.map(row => row.path), declarations: zip.declarations});
  return {sha256: sha(JSON.stringify(value)), ...value};
}

function scopeDifference(previous, candidate) {
  const oldFiles = new Map(previous.files.map(row => [row.path, row.sha256]));
  const newFiles = new Map(candidate.files.map(row => [row.path, row.sha256]));
  const before = scopeOf(previous);
  const after = scopeOf(candidate);
  return {
    added: [...newFiles.keys()].filter(path => !oldFiles.has(path)),
    removed: [...oldFiles.keys()].filter(path => !newFiles.has(path)),
    changed: [...newFiles.keys()].filter(path => oldFiles.has(path) && newFiles.get(path) !== oldFiles.get(path)),
    manifestFields: [...new Set([...Object.keys(before.manifest), ...Object.keys(after.manifest)])]
      .filter(key => !same(before.manifest[key], after.manifest[key])).sort(),
    resourceDeclarationsChanged: [...new Set([...Object.keys(before.declarations), ...Object.keys(after.declarations)])]
      .filter(path => !same(before.declarations[path], after.declarations[path])).sort(),
    editionChanged: !same(before.edition, after.edition),
    marketChannelChanged: !same(before.marketChannel, after.marketChannel),
  };
}

function assertStandardZip(zip) {
  requireThat(zip.manifest.manifest_version === 3 && zip.edition?.edition === 'standard' &&
    zip.marketChannel?.mode === 'production', 'Expected a Standard production Manifest V3 archive');
}

export function compareBundledToolReleases(candidate, baseline) {
  const previous = new Map((baseline?.officialTools ?? []).map(tool => [tool.toolId, tool]));
  return candidate.officialTools.flatMap(tool => {
    const prior = previous.get(tool.toolId);
    if (prior && prior.sha256 === tool.sha256 && prior.version === tool.version) return [];
    if (prior) {
      const before = prior.version.split('.').map(BigInt);
      const after = tool.version.split('.').map(BigInt);
      const firstDifference = after.findIndex((part, index) => part !== before[index]);
      requireThat(firstDifference !== -1 && after[firstDifference] > before[firstDifference],
        'Bundled tool ' + tool.toolId + ' changed without advancing its version: ' + prior.version + ' -> ' + tool.version);
    }
    return [{id: tool.toolId, previous: prior?.version ?? null, version: tool.version, sha256: tool.sha256}];
  });
}

function assertBuildAndPack(zip, build, pack) {
  const packageHash = sha(JSON.stringify(zip.files));
  requireThat(build.status === 'passed' && build.mode === 'production' && build.report?.edition === 'standard' &&
    build.sourceDriftDuringBuild?.length === 0, 'Missing stable Standard production build evidence');
  requireThat(same(zip.files, build.report.files) && build.report.packageHash === packageHash,
    'Final ZIP paths or file bytes differ from the verified build');
  requireThat(pack.status === 'passed' && pack.mode === 'production' && pack.edition === 'standard' &&
    pack.packageHash === packageHash && pack.zipSha256 === zip.zipSha256 && pack.bytes === zip.bytes,
    'Final ZIP differs from the pack receipt');
  requireThat(same(zip.builtinResources, build.report.builtinResources),
    'Final ZIP built-in resource manifest differs from the verified build');
  return packageHash;
}

async function assertSourceInputs(source, commit, inputs) {
  const objectFormat = git(source, 'rev-parse', '--show-object-format');
  const rows = capture('git', ['ls-tree', '-rz', commit], source).split('\0').filter(Boolean);
  const blobs = new Map(rows.map(row => {
    const split = row.indexOf('\t');
    return [row.slice(split + 1), row.slice(0, split).split(' ')[2]];
  }));
  requireThat(inputs?.length && new Set(inputs.map(input => input.path)).size === inputs.length,
    'Build input inventory missing or contains duplicate paths');
  for (const input of inputs) {
    const expected = blobs.get(input.path);
    requireThat(expected, 'Build input is outside the pinned source tree: ' + input.path);
    const raw = await readFile(join(source, input.path));
    const blob = createHash(objectFormat).update('blob ' + raw.length + '\0').update(raw).digest('hex');
    requireThat(blob === expected && raw.length === input.bytes && sha(raw) === input.sha256,
      'Build input differs from the pinned source tree: ' + input.path);
  }
}

async function committedFile(root, commit, path, workingFile = join(root, path)) {
  requireThat(git(root, 'ls-tree', commit, '--', path), 'Selected commit lacks required CWS source: ' + path);
  const pinned = execFileSync('git', ['show', commit + ':' + path], {cwd: root});
  const raw = await readFile(workingFile);
  requireThat(raw.equals(pinned), 'Use the CWS source file from the selected commit: ' + path);
  return sha(raw);
}

export async function gateIdentity(root, commit) {
  const launcherSha256 = await committedFile(root, commit, 'scripts/cws-package.mjs', launcher);
  const [zipInventorySha256, archiveVerifierSha256] = await Promise.all([
    committedFile(root, commit, 'scripts/zip-package.py', zipTool),
    committedFile(root, commit, 'scripts/pack-archive.mjs', archiveVerifier),
  ]);
  const hostSources = [];
  const toolingRoot = resolve(dirname(launcher), '..');
  for (const path of [...hostGateSources, requiredHostsPath, 'package.json', 'package-lock.json'].sort()) {
    const sha256 = await committedFile(root, commit, path, join(toolingRoot, path));
    hostSources.push({path, sha256});
    if (!path.endsWith('.js') && !path.endsWith('.mjs')) continue;
    const tree = parse(await readFile(join(toolingRoot, path), 'utf8'), {ecmaVersion: 'latest', sourceType: 'module'});
    const inspect = node => {
      if (!node || typeof node !== 'object') return;
      if (['ImportDeclaration', 'ImportExpression', 'ExportNamedDeclaration', 'ExportAllDeclaration'].includes(node.type) && node.source) {
        requireThat(node.source.type === 'Literal' && typeof node.source.value === 'string', 'Unpinned verifier import: ' + path);
        const specifier = node.source.value;
        if (specifier.startsWith('.')) {
          const dependency = relative(root, resolve(root, dirname(path), specifier));
          requireThat(hostGateSources.includes(dependency), 'Review and pin new verifier dependency: ' + dependency);
        } else requireThat(specifier.startsWith('node:'), 'Unexpected verifier dependency: ' + specifier);
      }
      for (const value of Object.values(node)) {
        if (Array.isArray(value)) value.forEach(inspect);
        else if (value && typeof value === 'object') inspect(value);
      }
    };
    inspect(tree);
  }
  return {commit, launcherSha256, zipInventorySha256, archiveVerifierSha256, hostSources};
}

async function committedBytes(root, commit, path) {
  return execFileSync('git', ['show', commit + ':' + path], {cwd: root, maxBuffer: 16 * 1024 * 1024});
}

function validateRequiredHosts(data) {
  requireThat(data.schema === 'opendesk.release-required-host-capabilities.v1' &&
    Array.isArray(data.required) && data.required.length === 1, 'Invalid required host declaration');
  for (const tool of data.required) {
    requireThat(tool.id === 'tab-shelf' && tool.format === 'opendesk.sidebar-tool.v1' &&
      typeof tool.version === 'string' && same(tool.capabilities, ['tabs.shelf']) &&
      /^[a-f0-9]{64}$/.test(tool.sha256) && typeof tool.provenance?.ownerCandidate === 'string',
    'Unsupported required host declaration');
  }
}

export async function readRequiredHosts(root, commit) {
  const raw = await committedBytes(root, commit, requiredHostsPath);
  const data = JSON.parse(raw);
  validateRequiredHosts(data);
  return {path: requiredHostsPath, sha256: sha(raw), data};
}

// Both candidate generation (including check-only) and delivery use this same
// mandatory path. Delivery reads host-tools, never the mutable project path.
export async function verifyRequiredHosts({root, commit, directory, archive, declaration, stage = false, hostTool}) {
  const expected = declaration ?? await readRequiredHosts(root, commit);
  validateRequiredHosts(expected.data);
  const results = [];
  for (const tool of expected.data.required) {
    const path = 'host-tools/' + tool.id + '.opendesk-tool.json';
    if (stage) {
      requireThat(typeof hostTool === 'string' && hostTool, 'Required --host-tool candidate is missing');
      const candidate = await readFile(resolve(hostTool));
      requireThat(sha(candidate) === tool.sha256, 'Required host tool SHA-256 differs from committed declaration');
      await mkdir(join(directory, 'host-tools'), {recursive: true});
      await writeFile(join(directory, path), candidate, {flag: 'wx'});
    }
    const raw = await readFile(join(directory, path));
    requireThat(sha(raw) === tool.sha256, 'Required host tool differs from committed declaration: ' + path);
    const actual = JSON.parse(raw);
    requireThat(['id', 'format', 'version'].every(key => actual[key] === tool[key]) && same(actual.capabilities, tool.capabilities),
      'Required host tool identity mismatch: ' + path);
    const result = await verifyReleaseHostCapabilities({zip: archive, tool: join(directory, path),
      build: join(directory, buildName), pack: join(directory, packName), commit, source: root});
    const zip = inventory(archive);
    requireThat(result.status === 'passed' && result.commit === commit && result.zipSha256 === zip.zipSha256 &&
      result.packageHash === sha(JSON.stringify(zip.files)), 'Required host result belongs to another candidate');
    results.push({id: tool.id, version: tool.version, path, sha256: sha(raw), result});
  }
  return {declaration: {path: expected.path, sha256: expected.sha256, required: expected.data.required}, tools: results};
}

async function fingerprintJsPin(source) {
  const {BUILTIN_CATALOG} = await import(pathToFileURL(join(source, 'src/libs/catalog.js')).href);
  return BUILTIN_CATALOG.libraries.fingerprintjs;
}

function assertPackFingerprintJs(zip, pack, pin) {
  const fingerprints = assertFingerprintJsResources(zip.files, zip.builtinResources, pin);
  requireThat(same(fingerprints, pack.fingerprintjs), 'Final ZIP FingerprintJS differs from the pack receipt');
  return fingerprints;
}

async function buildCandidate(options) {
  const {commit, 'check-only': checkOnly} = options;
  const root = git(undefined, 'rev-parse', '--show-toplevel');
  requireThat(git(root, 'rev-parse', commit + '^{commit}') === commit, 'Fetch the selected commit before building');
  if (!checkOnly) {
    const origin = git(root, 'remote', 'get-url', 'origin');
    requireThat(upstreams.has(origin), 'origin must be the official ' + project + ' repository');
    const remoteMain = git(root, 'ls-remote', '--exit-code', 'origin', 'refs/heads/main').split(/\s+/)[0];
    requireThat(remoteMain === commit, 'Selected commit must match the current official main: ' + remoteMain);
  }
  const gate = await gateIdentity(root, commit);

  const output = resolve(options.out);
  const baseline = options.baseline ? inventory(options.baseline) : null;
  if (baseline) {
    requireThat(baseline.zipSha256 === options['baseline-sha256'],
      'Prior submission ZIP SHA-256 mismatch: actual=' + baseline.zipSha256);
    assertStandardZip(baseline);
  }
  await mkdir(dirname(output), {recursive: true});
  await mkdir(output).catch(error => {
    if (error.code === 'EEXIST') throw new Error('Output already exists; select a fresh --out: ' + output);
    throw error;
  });
  const scratch = await mkdtemp(join(output, '.work-'));
  const source = join(scratch, 'source');
  const staged = join(output, '.pending');
  try {
    await mkdir(staged);
    execFileSync('git', ['clone', '--shared', '--no-checkout', '--quiet', '--', root, source], {stdio: 'inherit'});
    execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'core.autocrlf=false', 'checkout', '--quiet', '--detach', commit],
      {cwd: source, stdio: 'inherit'});
    const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('OPENDESK_')));
    Object.assign(env, {OPENDESK_BROWSER_EDITION: 'standard', OPENDESK_BUILD_EVIDENCE_DIR: staged,
      OPENDESK_PACKAGE_OUTPUT_DIR: staged, OPENDESK_PACKAGE_EVIDENCE_DIR: staged,
      OPENDESK_OUTPUT_GUARD_PORT: process.env.OPENDESK_OUTPUT_GUARD_PORT ?? '43130',
      ...(options.baseline ? {OPENDESK_UPGRADE_BASELINE_ZIP: resolve(options.baseline)} : {})});
    const npm = (...args) => execFileSync('npm', args, {cwd: source, env, stdio: 'inherit'});
    npm('run', 'check:brand');
    npm('ci', '--ignore-scripts', '--include=dev', '--no-audit', '--no-fund');
    npm('run', 'build');
    npm('run', 'pack');

    const archive = join(staged, zipName);
    npm('run', 'cws:readability', '--', archive);
    const zip = inventory(archive);
    assertStandardZip(zip);
    const build = await readJson(join(staged, buildName));
    const pack = await readJson(join(staged, packName));
    const fingerprintjs = assertPackFingerprintJs(zip, pack.data, await fingerprintJsPin(source));
    const packageHash = assertBuildAndPack(zip, build.data, pack.data);
    await assertSourceInputs(source, commit, build.data.sourceInputs);
    const requiredHosts = await verifyRequiredHosts({root: source, commit, directory: staged, archive, stage: true, hostTool: options['host-tool']});
    const lock = await readJson(join(source, 'package-lock.json'));
    const {data: manifest} = await readJson(join(source, 'manifest.json'));
    const {data: pkg} = await readJson(join(source, 'package.json'));
    requireThat(zip.manifest.version === manifest.version && zip.manifest.version_name === manifest.version_name &&
      manifest.version === pkg.version && pkg.version === lock.data.version &&
      pkg.version === lock.data.packages?.['']?.version, 'ZIP, source Manifest and npm versions differ');

    const scope = scopeOf(zip);
    const baselineScope = baseline && scopeOf(baseline);
    const difference = baseline && scopeDifference(baseline, zip);
    const bundledToolChanges = compareBundledToolReleases(zip, baseline);
    const approval = options['scope-sha256'] ?? baselineScope?.sha256;
    const scopeRecord = {commit, zipSha256: zip.zipSha256, version: zip.manifest.version,
      versionName: zip.manifest.version_name, scope,
      baseline: baseline && {zipSha256: baseline.zipSha256, version: baseline.manifest.version, scopeSha256: baselineScope.sha256},
      difference, bundledToolChanges};
    const scopePath = join(output, 'cws-scope.json');
    console.log(JSON.stringify({check: 'CWS_SCOPE', commit, baselineZipSha256: baseline?.zipSha256,
      candidateZipSha256: zip.zipSha256, version: zip.manifest.version, candidateScopeSha256: scope.sha256,
      difference, bundledToolChanges}));
    await writeFile(scopePath, JSON.stringify(scopeRecord, null, 2) + '\n', {flag: 'wx'});
    if (!checkOnly) {
      requireThat(scope.sha256 === approval,
        'Standard product scope differs from the approved scope: expected=' + approval + ' actual=' + scope.sha256 +
        '. Review ' + scopePath + ' before approving an intentional change.');
      const receipt = {schema, status: 'passed', commit, repository: project, ref: 'refs/heads/main',
        mode: 'production', edition: 'standard', version: zip.manifest.version, versionName: zip.manifest.version_name,
        scopeSha256: scope.sha256, baseline: scopeRecord.baseline, packageHash, zipSha256: zip.zipSha256,
        bytes: zip.bytes, files: zip.files.length, fingerprintjs, requiredHosts,
        lockfileSha256: lock.sha256, nodeVersion: process.version, gate,
        evidence: {buildSha256: build.sha256, packSha256: pack.sha256}};
      await writeFile(join(staged, receiptName), JSON.stringify(receipt, null, 2) + '\n', {flag: 'wx'});
    }
    // check-only retains this evidence as well, without creating a delivery receipt.
    await writeFile(join(staged, 'required-host-capabilities.json'), JSON.stringify(requiredHosts, null, 2) + '\n', {flag: 'wx'});
    const destination = join(output, checkOnly ? 'checked' : 'candidate');
    await rm(scratch, {recursive: true});
    await rename(staged, destination);
    console.log(JSON.stringify({status: 'passed', purpose: checkOnly ? 'ci-check' : 'cws-candidate', commit,
      version: zip.manifest.version, edition: 'standard', packageHash, zipSha256: zip.zipSha256,
      directory: destination, requiredHosts, receipt: checkOnly ? null : join(destination, receiptName)}));
  } catch (error) {
    await Promise.allSettled([scratch, staged].map(path => rm(path, {recursive: true, force: true})));
    throw error;
  }
}

async function verifyDelivery(options) {
  const {data: receipt} = await readJson(resolve(options.receipt));
  requireThat(receipt.schema === schema && receipt.status === 'passed' && receipt.repository === project &&
    receipt.ref === 'refs/heads/main' && receipt.mode === 'production' && receipt.edition === 'standard' &&
    receipt.commit === options.commit && receipt.zipSha256 === options['zip-sha256'],
    'Release receipt does not match the independently selected commit and ZIP SHA-256');
  const root = git(undefined, 'rev-parse', '--show-toplevel');
  requireThat(same(await gateIdentity(root, options.commit), receipt.gate),
    'Release receipt does not match the CWS gate from the selected commit');
  await Promise.all(['src/libs/catalog.js', 'src/libs/runtime-contract.js']
    .map(path => committedFile(root, options.commit, path)));
  const zip = inventory(options.zip);
  requireThat(zip.zipSha256 === receipt.zipSha256 && zip.bytes === receipt.bytes,
    'Delivery ZIP SHA-256 mismatch: expected=' + receipt.zipSha256 + ' actual=' + zip.zipSha256 +
    ' version=' + zip.manifest.version);
  assertStandardZip(zip);
  requireThat(zip.manifest.version === receipt.version && zip.manifest.version_name === receipt.versionName &&
    scopeOf(zip).sha256 === receipt.scopeSha256 && zip.files.length === receipt.files,
    'Delivery ZIP version or product scope differs from the release receipt');
  const evidenceDir = dirname(resolve(options.receipt));
  const build = await readJson(join(evidenceDir, buildName));
  const pack = await readJson(join(evidenceDir, packName));
  requireThat(build.sha256 === receipt.evidence?.buildSha256 && pack.sha256 === receipt.evidence?.packSha256,
    'Build or pack evidence SHA-256 differs from the release receipt');
  requireThat(assertBuildAndPack(zip, build.data, pack.data) === receipt.packageHash,
    'Verified package identity differs from the release receipt');
  const requiredHosts = await verifyRequiredHosts({root, commit: options.commit, directory: evidenceDir, archive: options.zip});
  requireThat(same(requiredHosts, receipt.requiredHosts), 'Required host verification differs from the release receipt');
  const fingerprintjs = assertPackFingerprintJs(zip, pack.data, await fingerprintJsPin(root));
  requireThat(same(receipt.fingerprintjs, fingerprintjs),
    'FingerprintJS verification differs from the release receipt');
  console.log(JSON.stringify({status: 'passed', check: 'cws-delivery', file: resolve(options.zip),
    commit: receipt.commit, version: receipt.version, edition: receipt.edition, scopeSha256: receipt.scopeSha256,
    zipSha256: zip.zipSha256, packageHash: receipt.packageHash, files: receipt.files, requiredHosts}));
}

function parseOptions() {
  const {values: options} = parseArgs({options: {
    'check-only': {type: 'boolean'}, verify: {type: 'boolean'}, commit: {type: 'string'},
    out: {type: 'string'}, baseline: {type: 'string'}, 'baseline-sha256': {type: 'string'},
    'scope-sha256': {type: 'string'}, receipt: {type: 'string'}, zip: {type: 'string'},
    'zip-sha256': {type: 'string'}, 'host-tool': {type: 'string'},
  }});
  const usage = 'npm run cws:package -- --commit <sha> --host-tool <approved-tool.json> --out <new-directory> --baseline <previous.zip> --baseline-sha256 <sha256> [--scope-sha256 <reviewed-sha256>]' +
    '\nCI: add --check-only; baseline is optional.' +
    '\nDelivery: npm run cws:package -- --verify --commit <sha> --zip <file> --receipt <cws-release.json> --zip-sha256 <selected-sha256>';
  requireThat(/^[a-f0-9]{40}$/.test(options.commit ?? ''), usage);
  for (const key of ['baseline-sha256', 'scope-sha256', 'zip-sha256']) {
    if (key in options) requireThat(/^[a-f0-9]{64}$/.test(options[key]), 'Expected a SHA-256 for --' + key);
  }
  if (options.verify) {
    requireThat(options.receipt && options.zip && options['zip-sha256'] &&
      !options.out && !options['host-tool'] && !options['check-only'] && !options.baseline && !options['baseline-sha256'] && !options['scope-sha256'], usage);
  } else {
    requireThat(options.out && options['host-tool'] && !options.receipt && !options.zip && !options['zip-sha256'] &&
      (Boolean(options.baseline) === Boolean(options['baseline-sha256'])) &&
      (options['check-only'] ? !options['scope-sha256'] : options.baseline), usage);
  }
  return options;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) try {
  const options = parseOptions();
  await (options.verify ? verifyDelivery(options) : buildCandidate(options));
} catch (error) {
  console.error('CWS gate failed: ' + error.message);
  process.exitCode = 1;
}
