import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, mkdirSync, writeFileSync, copyFileSync} from 'node:fs';
import {mkdtemp, readFile, writeFile, rm, access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inventory} from '../../scripts/pack-archive.mjs';
import {verifyReleaseHostCapabilities} from '../../scripts/verify-release-host-capabilities.mjs';
import {verifyRequiredHosts, requiredHostsPath, hostGateSources} from '../../scripts/cws-package.mjs';

// Keep the ordinary Node test entry working while executing every VM case.
if (!vm.SourceTextModule) {
  test('CWS host capability suite in isolated VM', () => {
    const env = {...process.env};
    delete env.NODE_TEST_CONTEXT;
    const result = spawnSync(process.execPath,
      ['--experimental-vm-modules', '--test', fileURLToPath(import.meta.url)],
      {encoding: 'utf8', timeout: 30000, env});
    assert.equal(result.status, 0, result.stdout + '\n' + result.stderr);
    assert.match(result.stdout, /CWS delivery reruns helper from host-tools/);
    assert.match(result.stdout, /CWS check-only invokes helper and rejects old store ZIP/);
  });
} else {
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const fixture = join(root, 'work/tabdepot-graydove-2.0.8.Xu6G60');
const commit = '09ca846640858108f8bb701cd20b841fb235f724';
const sourcePath = 'projects/tab-depot/tab-shelf.opendesk-tool.json';
const hostTool = join(fixture, 'tab-depot.opendesk-tool.json');
const zipName = 'opendesk-browser-production.zip';
const sha = raw => createHash('sha256').update(raw).digest('hex');
const declarationRaw = await readFile(join(root, requiredHostsPath));
const declaration = {path: requiredHostsPath, sha256: sha(declarationRaw), data: JSON.parse(declarationRaw)};
let retainedReason;
try {
  for (const path of [hostTool, join(fixture, zipName), join(fixture, 'build-production.json'),
    join(fixture, 'pack-production.json'), join(root, 'work/graydove-cws-gate-20261202/previous-submission.zip')]) await access(path);
  execFileSync('git', ['cat-file', '-e', commit + '^{commit}'], {cwd: root, stdio: 'pipe'});
} catch {
  retainedReason = 'NOT_TESTED: retained release artifacts or historical commit unavailable';
}
const retained = {skip: retainedReason || false};
const toolRaw = retainedReason ? null : await readFile(hostTool);

// Execute the real CWS entry functions against real retained artifacts and the
// real capability verifier. Only Git's *synthetic new gate commit identities*,
// unrelated FingerprintJS pin and npm/clone boundaries are stubbed. No npm,
// build, checkout, new commit, worktree or network request is executed.
// The actual historical commit lacks the new gate sources and has tool 1.0.0;
// it must not be relabeled as a successful current CWS release.
async function harness(t, {omitClosurePath} = {}) {
  assert.equal(typeof vm.SourceTextModule, 'function', 'run with --experimental-vm-modules');
  const temp = await mkdtemp(join(tmpdir(), 'cws-host-capabilities-'));
  t.after(() => rm(temp, {recursive: true, force: true}));
  const state = {calls: [], missing: null, drift: null, helperCalls: [], archive: join(fixture, zipName)};
  const fakeFingerprint = {syntheticUnrelatedFingerprintGate: true};
  const git = (command, args, options = {}) => {
    if (command === 'npm') {
      state.calls.push(args.join(' '));
      if (args.join(' ') === 'run pack') {
        const directory = options.env.OPENDESK_PACKAGE_OUTPUT_DIR;
        copyFileSync(state.archive, join(directory, zipName));
        copyFileSync(join(fixture, 'build-production.json'), join(directory, 'build-production.json'));
        const pack = JSON.parse(readFileSync(join(fixture, 'pack-production.json')));
        pack.fingerprintjs = fakeFingerprint;
        writeFileSync(join(directory, 'pack-production.json'), JSON.stringify(pack));
      }
      return '';
    }
    assert.equal(command, 'git', 'unexpected process execution');
    if (args[0] === 'clone') {
      const source = args.at(-1);
      mkdirSync(source, {recursive: true});
      // Read-only archive of existing committed sources; extract into the
      // test's temporary directory. No build output or live watcher is touched.
      const build = JSON.parse(readFileSync(join(fixture, 'build-production.json')));
      const paths = [...new Set([...build.sourceInputs.map(row => row.path), ...build.bundleModules.flatMap(row =>
        row.modules.map(module => module.path).filter(path => !path.startsWith('node_modules/') && !path.startsWith('virtual:')))])];
      const archive = execFileSync('git', ['archive', commit, '--', ...paths], {cwd: root, maxBuffer: 128 * 1024 * 1024});
      execFileSync('tar', ['-x', '-C', source], {input: archive});
      writeFileSync(join(source, '.git'), 'gitdir: ' + join(root, '.git') + '\n');
      return '';
    }
    if (args.includes('checkout')) return '';
    if (args[0] === 'rev-parse' && args[1] === '--show-toplevel') return root + '\n';
    if (args[0] === 'rev-parse' && args[1] === commit + '^{commit}') return commit + '\n';
    if (args[0] === 'ls-tree' && args.includes('--')) return 'synthetic existing gate source\n';
    if (args[0] === 'show') {
      const path = args[1].slice(commit.length + 1);
      if (path === state.missing) throw Error('synthetic missing committed material: ' + path);
      if (path === state.drift) return Buffer.from('synthetic committed drift');
      if (path === sourcePath) throw Error('CWS must not read a committed tool blob');
      if (path === requiredHostsPath) return state.declarationRaw ?? declarationRaw;
      return readFileSync(join(root, path));
    }
    return execFileSync(command, args, options);
  };
  let code = await readFile(join(root, 'scripts/cws-package.mjs'), 'utf8');
  if (omitClosurePath) code = code.replace("'" + omitClosurePath + "',", '');
  const entry = new vm.SourceTextModule(code + '\nexport {buildCandidate, verifyDelivery, scopeOf};', {
    identifier: new URL('../../scripts/cws-package.mjs', import.meta.url).href,
    initializeImportMeta(meta) { meta.url = new URL('../../scripts/cws-package.mjs', import.meta.url).href; },
    importModuleDynamically: async specifier => {
      const module = new vm.SyntheticModule(['BUILTIN_CATALOG'], function() {
        this.setExport('BUILTIN_CATALOG', {libraries: {fingerprintjs: {}}});
      });
      await module.link(() => {}); await module.evaluate(); return module;
    },
  });
  await entry.link(async specifier => {
    let exports;
    if (specifier === 'node:child_process') exports = {execFileSync: git};
    else if (specifier === './pack-archive.mjs') exports = {inventory,
      zipTool: join(root, 'scripts/zip-package.py'), assertFingerprintJsResources: () => fakeFingerprint};
    else if (specifier === './verify-release-host-capabilities.mjs') exports = {verifyReleaseHostCapabilities: async args => {
      state.helperCalls.push(args);
      return verifyReleaseHostCapabilities(args);
    }};
    else exports = await import(specifier);
    return new vm.SyntheticModule(Object.keys(exports), function() {
      for (const [name, value] of Object.entries(exports)) this.setExport(name, value);
    });
  });
  await entry.evaluate();
  return {temp, state, cws: entry.namespace};
}

test('declaration is the exact requested TabDepot promise, not a permission grant', () => {
  assert.deepEqual(declaration.data.required, [{id: 'tab-shelf', format: 'opendesk.sidebar-tool.v1', version: '1.0.3',
    capabilities: ['tabs.shelf'], sha256: 'cfe199853cc9cd39cdd5a0cbf57d67083c0271c1bd483ba58baa5ea2f574a563', provenance: declaration.data.required[0].provenance}]);
  assert.match(declaration.data.purpose, /not an approval or permission grant/);
  assert.ok(hostGateSources.includes('src/scripting/user-scripts/page-install-package.js'));
  assert.ok(hostGateSources.includes('src/platform/tasks/params-v2.js'));
});

test('real external 1.0.3 candidate passes although committed original tool is 1.0.0', retained, async t => {
  const temp = await mkdtemp(join(tmpdir(), 'cws-host-historical-'));
  t.after(() => rm(temp, {recursive: true, force: true}));
  const historical = execFileSync('git', ['show', commit + ':' + sourcePath], {cwd: root});
  assert.equal(JSON.parse(historical).version, '1.0.0');
  for (const path of ['build-production.json', 'pack-production.json']) copyFileSync(join(fixture, path), join(temp, path));
  // Supply the not-yet-committed declaration explicitly for this adapter unit
  // test; production callers always load it from their selected commit.
  const result = await verifyRequiredHosts({root, commit, directory: temp, archive: join(fixture, zipName),
    declaration, stage: true, hostTool});
  assert.equal(result.tools[0].sha256, sha(toolRaw));
  assert.equal(result.tools[0].result.status, 'passed');
  assert.deepEqual(await readFile(join(temp, 'host-tools/tab-shelf.opendesk-tool.json')), toolRaw);
});

test('CWS check-only really invokes helper and retains bound tool/evidence before promotion', retained, async t => {
  const {cws, state, temp} = await harness(t);
  const out = join(temp, 'output');
  await cws.buildCandidate({commit, out, 'check-only': true, 'host-tool': hostTool});
  assert.equal(state.helperCalls.length, 1);
  assert.equal(state.helperCalls[0].commit, commit);
  assert.ok(state.helperCalls[0].source.endsWith('/source'));
  const directory = join(out, 'checked');
  assert.deepEqual(await readFile(join(directory, 'host-tools/tab-shelf.opendesk-tool.json')), toolRaw);
  const evidence = JSON.parse(await readFile(join(directory, 'required-host-capabilities.json')));
  assert.equal(evidence.declaration.sha256, sha(declarationRaw));
  assert.equal(evidence.tools[0].sha256, sha(toolRaw));
  assert.equal(evidence.tools[0].result.zipSha256, inventory(join(directory, zipName)).zipSha256);
  assert.equal(evidence.tools[0].result.native, 'NOT_TESTED');
  await assert.rejects(access(join(directory, 'cws-release.json')), /ENOENT/);
});

test('CWS delivery reruns helper from host-tools without the deleted working tool', retained, async t => {
  const {cws, state, temp} = await harness(t);
  const directory = join(temp, 'delivery');
  mkdirSync(directory);
  for (const path of [zipName, 'build-production.json', 'pack-production.json']) copyFileSync(join(fixture, path), join(directory, path));
  const packPath = join(directory, 'pack-production.json');
  const pack = JSON.parse(await readFile(packPath));
  pack.fingerprintjs = {syntheticUnrelatedFingerprintGate: true};
  await writeFile(packPath, JSON.stringify(pack));
  const archive = join(directory, zipName), zip = inventory(archive);
  const requiredHosts = await cws.verifyRequiredHosts({root, commit, directory, archive, stage: true, hostTool});
  const receipt = {schema: 'opendesk.cws-release.v1', status: 'passed', repository: 'shopable-ai/opendesk-browser',
    ref: 'refs/heads/main', mode: 'production', edition: 'standard', commit, zipSha256: zip.zipSha256,
    bytes: zip.bytes, version: zip.manifest.version, versionName: zip.manifest.version_name,
    scopeSha256: cws.scopeOf(zip).sha256, files: zip.files.length, packageHash: pack.packageHash,
    fingerprintjs: pack.fingerprintjs, requiredHosts, gate: await cws.gateIdentity(root, commit),
    evidence: {buildSha256: sha(await readFile(join(directory, 'build-production.json'))), packSha256: sha(await readFile(packPath))}};
  const receiptPath = join(directory, 'cws-release.json');
  await writeFile(receiptPath, JSON.stringify(receipt));
  const options = {commit, zip: archive, receipt: receiptPath, 'zip-sha256': zip.zipSha256};
  state.helperCalls.length = 0;
  await cws.verifyDelivery(options);
  assert.equal(state.helperCalls.length, 1);
  assert.equal(state.helperCalls[0].tool, join(directory, 'host-tools/tab-shelf.opendesk-tool.json'));
  assert.equal(state.helperCalls[0].source, root);
  delete receipt.requiredHosts;
  await writeFile(receiptPath, JSON.stringify(receipt));
  await assert.rejects(cws.verifyDelivery(options), /Required host verification differs/);
  await writeFile(join(directory, 'host-tools/tab-shelf.opendesk-tool.json'), Buffer.concat([toolRaw, Buffer.from(' ')]));
  await assert.rejects(cws.verifyDelivery(options), /Required host tool differs from committed declaration/);
  await rm(join(directory, 'host-tools/tab-shelf.opendesk-tool.json'));
  await assert.rejects(cws.verifyDelivery(options), /ENOENT/);
});

for (const path of [requiredHostsPath]) test('CWS check-only rejects missing committed material: ' + path, async t => {
  const {cws, state, temp} = await harness(t);
  state.missing = path;
  await assert.rejects(cws.buildCandidate({commit, out: join(temp, 'output'), 'check-only': true, 'host-tool': hostTool}), /missing committed material/);
  assert.equal(state.helperCalls.length, 0);
  await assert.rejects(access(join(temp, 'output/checked')), /ENOENT/);
});

test('gate identity pins normalizer transitive imports and package/lock bytes', async t => {
  const {cws, state} = await harness(t);
  const gate = await cws.gateIdentity(root, commit);
  for (const path of ['package.json', 'package-lock.json', ...hostGateSources]) assert.ok(gate.hostSources.some(row => row.path === path));
  state.drift = 'src/ui/sidebar-tools/localization.js';
  await assert.rejects(cws.gateIdentity(root, commit), /Use the CWS source file/);
  state.drift = 'package-lock.json';
  await assert.rejects(cws.gateIdentity(root, commit), /Use the CWS source file/);
});

test('gate identity rejects a transitive dependency omitted from its fixed closure list', async t => {
  const {cws} = await harness(t, {omitClosurePath: 'src/platform/tasks/params-v2.js'});
  await assert.rejects(cws.gateIdentity(root, commit), /Review and pin new verifier dependency: src\/platform\/tasks\/params-v2.js/);
});

test('current release cannot bypass its host promise with an empty declaration', async t => {
  const {cws, state, temp} = await harness(t);
  state.declarationRaw = Buffer.from(JSON.stringify({...declaration.data, required: []}));
  await assert.rejects(cws.verifyRequiredHosts({root, commit, directory: temp, archive: state.archive}), /Invalid required host declaration/);
  assert.equal(state.helperCalls.length, 0);
  await assert.rejects(cws.verifyRequiredHosts({root, commit, directory: temp, archive: state.archive,
    declaration: {...declaration, data: {...declaration.data, required: []}}}), /Invalid required host declaration/);
});

test('CWS refuses wrong external candidate SHA before invoking helper', async t => {
  const {cws, state, temp} = await harness(t);
  const wrongTool = join(temp, 'wrong-tool.json');
  await writeFile(wrongTool, JSON.stringify({id: 'tab-shelf', version: '1.0.0'}));
  await assert.rejects(cws.verifyRequiredHosts({root, commit, directory: temp, archive: state.archive,
    stage: true, hostTool: wrongTool}), /SHA-256 differs from committed declaration/);
  assert.equal(state.helperCalls.length, 0);
});

test('CWS refuses missing explicit candidate material', async t => {
  const {cws, state, temp} = await harness(t);
  await assert.rejects(cws.verifyRequiredHosts({root, commit, directory: temp, archive: state.archive, stage: true}), /--host-tool/);
  await assert.rejects(cws.verifyRequiredHosts({root, commit, directory: temp, archive: state.archive,
    stage: true, hostTool: join(temp, 'missing-tool.json')}), /ENOENT/);
  assert.equal(state.helperCalls.length, 0);
});

test('actual CWS CLI rejects check-only without --host-tool before doing any build', async t => {
  const temp = await mkdtemp(join(tmpdir(), 'cws-host-cli-'));
  t.after(() => rm(temp, {recursive: true, force: true}));
  assert.throws(() => execFileSync(process.execPath, [join(root, 'scripts/cws-package.mjs'), '--check-only',
    '--commit', commit, '--out', join(temp, 'unused')], {cwd: root, stdio: 'pipe'}), error =>
    error.status !== 0 && /--host-tool/.test(error.stderr.toString()));
  await assert.rejects(access(join(temp, 'unused')), /ENOENT/);
});

test('CWS check-only invokes helper and rejects old store ZIP mixed with new build evidence', retained, async t => {
  const {cws, state, temp} = await harness(t);
  // Test the actual shared host gate with all supplied material, so the helper
  // itself must reject the mixed ZIP rather than an unrelated CWS pin.
  for (const path of ['build-production.json', 'pack-production.json']) copyFileSync(join(fixture, path), join(temp, path));
  await assert.rejects(cws.verifyRequiredHosts({root, commit, directory: temp,
    archive: join(root, 'work/graydove-cws-gate-20261202/previous-submission.zip'), stage: true, hostTool}), /ZIP file bytes differ/);
  assert.equal(state.helperCalls.length, 1);
});

}
