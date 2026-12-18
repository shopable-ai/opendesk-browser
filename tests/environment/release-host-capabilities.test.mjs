import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, writeFile, rm, access} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve, join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inventory} from '../../scripts/pack-archive.mjs';
import {verifyReleaseHostCapabilities, hostCapabilityArguments} from '../../scripts/verify-release-host-capabilities.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const prefix = 'projects/tab-depot/';
const contract = prefix + 'trusted/contract.js', service = prefix + 'trusted/service.js';
const adapter = prefix + 'trusted/tool-host.js';
const swDependency = 'src/platform/protocol.js', hostDependency = 'src/ui/sidebar-tools.js';
const otherProject = 'projects/reading-toc/trusted/policy.js';
const sw = 'function install(api){api.runtime.onMessage.addListener(message=>{if(message.protocol!=="opendesk.tab-shelf.v1")return false;return true})}install(chrome);';
const host = 'const adapter=Object.freeze({matches(tool){return tool.id==="tab-shelf"},mount(api){return api.runtime.sendMessage({protocol:"opendesk.tab-shelf.v1"})}});Object.defineProperty(globalThis,"__opendeskTrustedTabShelfUI",{value:adapter});';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const paths = [contract, service, adapter, otherProject, swDependency, hostDependency, 'manifest.json', 'src/sw.js', 'src/entrypoints/background.js',
  'src/entrypoints/sidebar-tool-host.js', ...['compatibility.html', 'style.css', 'compatibility.js'].map(path => prefix + 'src/' + path)];
// Small synthetic archives exercise evidence validation without building or running Chrome.
// Source identities still come from real committed blobs; no test commits/worktrees.
async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'release-host-capabilities-'));
  t.after(() => rm(dir, {recursive: true, force: true}));
  const commit = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
  const batch = execFileSync('git', ['cat-file', '--batch'], {cwd: root,
    input: paths.map(path => commit + ':' + path + '\n').join('')});
  let offset = 0;
  const sources = paths.map(path => {
    const end = batch.indexOf(10, offset);
    const [blob, type, size] = batch.subarray(offset, end).toString().split(' ');
    assert.equal(type, 'blob', path);
    offset = end + 1;
    const raw = batch.subarray(offset, offset + Number(size));
    offset += Number(size) + 1;
    return {path, blob, raw, bytes: raw.length, sha256: sha(raw)};
  });
  const source = path => sources.find(row => row.path === path);
  const files = {
    'manifest.json': JSON.stringify({...JSON.parse(source('manifest.json').raw), background: {service_worker: 'sw.js'}}),
    'framework/browser-edition.json': JSON.stringify({edition: 'standard'}),
    'marketplace/channel.json': JSON.stringify({mode: 'production'}),
    'sw.js': sw, 'ui/sidebar-tool-host.js': host,
  };
  const tool = {format: 'opendesk.sidebar-tool.v1', id: 'tab-shelf', version: '1.0.3', title: 'TabDepot',
    description: 'TabDepot release check', capabilities: ['tabs.shelf'],
    ...Object.fromEntries([['html', 'compatibility.html'], ['css', 'style.css'], ['js', 'compatibility.js']]
      .map(([field, path]) => [field, source(prefix + 'src/' + path).raw.toString()]))};
  const options = {zip: join(dir, 'candidate.zip'), tool: join(dir, 'tool.json'),
    build: join(dir, 'build.json'), pack: join(dir, 'pack.json'), commit, source: root};
  let build, pack;
  async function archive() {
    execFileSync('python3', ['-c', 'import sys,json,zipfile\nwith zipfile.ZipFile(sys.argv[1],"w") as z:\n for p,b in json.load(sys.stdin).items(): z.writestr(p,b)', options.zip],
      {input: JSON.stringify(files)});
    const zip = inventory(options.zip), packageHash = sha(JSON.stringify(zip.files));
    const modules = required => required.map(path => ({path, renderedLength: 1,
      ...(path.startsWith('projects/') ? {reviewedFirstPartyBlob: source(path).blob} : {})}));
    build = {status: 'passed', mode: 'production', sourceDriftDuringBuild: [],
      // Real builder puts project source identities in bundleModules, not sourceInputs.
      sourceInputs: sources.filter(row => !row.path.startsWith('projects/')).map(({path, bytes, sha256}) => ({path, bytes, sha256})),
      bundleModules: [
        {target: 'sw.js', modules: modules([service, contract, otherProject, swDependency, 'src/sw.js', 'src/entrypoints/background.js'])},
        {target: 'ui/sidebar-tool-host.js', modules: modules([adapter, contract, hostDependency, 'src/entrypoints/sidebar-tool-host.js',
          ...paths.filter(path => path.startsWith(prefix + 'src/'))])},
      ].map(row => ({...row, ...zip.files.find(file => file.path === row.target)})),
      report: {status: 'passed', mode: 'production', edition: 'standard', files: zip.files, packageHash, builtinResources: zip.builtinResources}};
    pack = {status: 'passed', mode: 'production', edition: 'standard', packageHash, bytes: zip.bytes, zipSha256: zip.zipSha256};
  }
  async function save() {
    await Promise.all([[options.tool, tool], [options.build, build], [options.pack, pack]]
      .map(([path, value]) => writeFile(path, JSON.stringify(value))));
  }
  await archive();
  await save();
  return {options, files, tool, get build() { return build; }, get pack() { return pack; }, archive, save};
}

test('small archive binds committed source, graph, package identity and AST registration', async t => {
  const f = await fixture(t);
  const result = await verifyReleaseHostCapabilities(f.options);
  assert.equal(result.native, 'NOT_TESTED');
  assert.equal(result.evidence, 'PACKAGE/BUILD closure');
  assert.equal(result.bundles.length, 2);
  assert.ok(result.projectSources.some(row => row.path === contract && row.sha256.length === 64));
});

test('known WXT IIFEs and lexical entry calls establish registration', async t => {
  const f = await fixture(t);
  f.files['sw.js'] = 'var sw=(()=>{try{' + sw + '}catch(error){throw error}})();';
  f.files['ui/sidebar-tool-host.js'] = 'var host=(()=>{const entry=()=>{' + host + '};return(()=>{try{entry()}catch(error){throw error}})()})();';
  await f.archive();
  await f.save();
  assert.equal((await verifyReleaseHostCapabilities(f.options)).status, 'passed');
});

test('literal diagnostic table initialization before the WXT entry preserves registration evidence', async t => {
  const f = await fixture(t);
  f.files['sw.js'] = 'var sw=(()=>{const table={ordinary:"E_ORDINARY"}, codes=new Set;' +
    'for(const code of Object.values(table))codes.add(code);' + sw + '})();';
  await f.archive();
  await f.save();
  assert.equal((await verifyReleaseHostCapabilities(f.options)).status, 'passed');
});

for (const [name, mutate, error] of [
  ['wrong tool ID', f => { f.tool.id = 'other-tool'; }, /TabDepot/],
  ['wrong capability', f => { f.tool.capabilities = []; }, /expected TabDepot/],
  ['wrong format', f => { f.tool.format = 'other-format'; }, /工具|TabDepot/],
  ['changed adapter payload', f => { f.tool.css += ' '; }, /adapter identity/],
  ['source hash drift', f => { f.build.sourceInputs[0].sha256 = '0'.repeat(64); }, /sourceInputs drift/],
  ['source size drift', f => { f.build.sourceInputs[0].bytes++; }, /sourceInputs drift/],
  ['missing source inventory', f => { delete f.build.sourceInputs; }, /sourceInputs/],
  ['duplicate source', f => { f.build.sourceInputs.push(f.build.sourceInputs[0]); }, /duplicate source/],
  ['project contract drift', f => { f.build.bundleModules[0].modules.find(row => row.path === contract).reviewedFirstPartyBlob = '0'.repeat(40); }, /source identity/],
  ['missing service graph', f => { f.build.bundleModules[0].modules = f.build.bundleModules[0].modules.filter(row => row.path !== service); }, /required module absent/],
  ['missing adapter graph', f => { f.build.bundleModules[1].modules = f.build.bundleModules[1].modules.filter(row => row.path !== adapter); }, /required module absent/],
  ['missing shared contract graph', f => { f.build.bundleModules[1].modules = f.build.bundleModules[1].modules.filter(row => row.path !== contract); }, /required module absent/],
  ['wrong bundle hash', f => { f.build.bundleModules[0].sha256 = '0'.repeat(64); }, /bundle hash/],
  ['wrong pack byte count', f => { f.pack.bytes++; }, /pack receipt/],
  ['wrong pack ZIP hash', f => { f.pack.zipSha256 = '0'.repeat(64); }, /pack receipt/],
  ['wrong pack package hash', f => { f.pack.packageHash = '0'.repeat(64); }, /pack receipt/],
  ['missing pack status', f => { delete f.pack.status; }, /pack receipt/],
  ['missing build status', f => { delete f.build.status; }, /build receipt/],
  ['unstable build', f => { f.build.sourceDriftDuringBuild.push('src/sw.js'); }, /build receipt/],
  ['missing SW non-entry source identity', f => { f.build.sourceInputs = f.build.sourceInputs.filter(row => row.path !== swDependency); }, /repository module lacks source identity/],
  ['missing Host non-entry source identity', f => { f.build.sourceInputs = f.build.sourceInputs.filter(row => row.path !== hostDependency); }, /repository module lacks source identity/],
  ['SW non-entry source byte drift', f => { f.build.sourceInputs.find(row => row.path === swDependency).sha256 = '0'.repeat(64); }, /sourceInputs drift/],
  ['Host non-entry source byte drift', f => { f.build.sourceInputs.find(row => row.path === hostDependency).bytes++; }, /sourceInputs drift/],
  ['other project reviewed blob drift', f => { f.build.bundleModules[0].modules.find(row => row.path === otherProject).reviewedFirstPartyBlob = '0'.repeat(40); }, /source identity/],
  ['other project missing reviewed blob', f => { delete f.build.bundleModules[0].modules.find(row => row.path === otherProject).reviewedFirstPartyBlob; }, /repository module lacks source identity/],
]) test(name + ' fails closed', async t => {
  const f = await fixture(t);
  mutate(f);
  await f.save();
  await assert.rejects(verifyReleaseHostCapabilities(f.options), error);
});

for (const target of ['sw.js', 'ui/sidebar-tool-host.js']) {
  test('same scope but changed bytes rejected: ' + target, async t => {
    const f = await fixture(t);
    const build = structuredClone(f.build), pack = structuredClone(f.pack);
    f.files[target] += '\n// different bytes, identical declarations';
    await f.archive();
    await writeFile(f.options.build, JSON.stringify(build));
    await writeFile(f.options.pack, JSON.stringify(pack));
    await assert.rejects(verifyReleaseHostCapabilities(f.options), /ZIP file bytes differ/);
  });
  test('coherent receipts cannot hide old or marker-only bundle: ' + target, async t => {
    const f = await fixture(t);
    f.files[target] = 'const markers=["opendesk.tab-shelf.v1","__opendeskTrustedTabShelfUI"];';
    await f.archive();
    await f.save();
    await assert.rejects(verifyReleaseHostCapabilities(f.options), target === 'sw.js' ? /SW lacks/ : /sidebar lacks/);
  });
}

test('uncalled SW installer is not executable registration evidence', async t => {
  const f = await fixture(t);
  f.files['sw.js'] = sw.replace('install(chrome);', '');
  await f.archive();
  await f.save();
  await assert.rejects(verifyReleaseHostCapabilities(f.options), /SW lacks/);
});

for (const [name, target, code] of [
  ['SW if(false) call', 'sw.js', sw.replace('install(chrome);', 'if(false)install(chrome);')],
  ['SW false logical call', 'sw.js', sw.replace('install(chrome);', 'false&&install(chrome);')],
  ['SW conditional call', 'sw.js', sw.replace('install(chrome);', 'false?install(chrome):null;')],
  ['SW scope-local namesake call', 'sw.js', sw.replace('install(chrome);', 'function other(){function install(){} install(chrome)}other();')],
  ['SW parameter shadow', 'sw.js', sw.replace('install(chrome);', '(function(install){install(chrome)})(()=>{});')],
  ['SW dead var shadows installer', 'sw.js', sw.replace('install(chrome);', '(function(){if(false){var install}install(chrome)})();')],
  ['SW conditional reassignment', 'sw.js', sw.replace('install(chrome);', 'if(true)install=()=>{};install(chrome);')],
  ['SW installer only in a table loop', 'sw.js', 'const table={};' + sw.replace('install(chrome);', 'for(const code of Object.values(table))install(chrome);')],
  ['SW table loop may exit before installer', 'sw.js', '(function(){const table={one:1};for(const code of Object.values(table))return;' + sw + '})();'],
  ['SW unknown iterable before installer', 'sw.js', 'for(const code of unknown)void code;' + sw],
  ['SW unreachable after return', 'sw.js', '(function(){return;' + sw + '})();'],
  ['SW unreachable after try return', 'sw.js', '(function(){try{return;}catch(e){}' + sw + '})();'],
  ['SW unreachable after conditional return', 'sw.js', '(function(){if(true)return;' + sw + '})();'],
  ['Host registration in uncalled function', 'ui/sidebar-tool-host.js', 'function unused(){' + host + '}'],
  ['Host conditional registration', 'ui/sidebar-tool-host.js', 'if(false){' + host + '}'],
  ['Host false logical entry', 'ui/sidebar-tool-host.js', 'false&&(()=>{' + host + '})();'],
  ['Host unreachable after return', 'ui/sidebar-tool-host.js', '(()=>{return;' + host + '})();'],
  ['Host same-name entry in different scope', 'ui/sidebar-tool-host.js', 'function entry(){' + host + '}function other(){const entry=()=>{};entry()}other();'],
  ['Host adapter in unrelated scope', 'ui/sidebar-tool-host.js', host.replace('const adapter=', 'function unused(){const adapter=').replace(';Object.defineProperty', ';}Object.defineProperty')],
]) test(name + ' cannot establish executable registration', async t => {
  const f = await fixture(t);
  f.files[target] = code;
  await f.archive();
  await f.save();
  await assert.rejects(verifyReleaseHostCapabilities(f.options), target === 'sw.js' ? /SW lacks/ : /sidebar lacks/);
});

test('coherent receipts with wrong release version fail closed', async t => {
  const f = await fixture(t);
  const manifest = JSON.parse(f.files['manifest.json']);
  manifest.version = '99.0.0';
  f.files['manifest.json'] = JSON.stringify(manifest);
  await f.archive();
  await f.save();
  await assert.rejects(verifyReleaseHostCapabilities(f.options), /release identity differs/);
});

test('unsafe ZIP paths and bad CRC fail through the existing inventory', async t => {
  const f = await fixture(t);
  f.files['../escape.js'] = 'unsafe';
  await f.archive().then(() => assert.fail('unsafe archive accepted'), error => assert.match(error.message, /ZIP inventory failed|Unsupported ZIP member/));
  delete f.files['../escape.js'];
  await f.archive();
  const bytes = await readFile(f.options.zip);
  const marker = Buffer.from(sw);
  const offset = bytes.indexOf(marker);
  assert.ok(offset >= 0);
  bytes[offset] ^= 1;
  await writeFile(f.options.zip, bytes);
  await assert.rejects(verifyReleaseHostCapabilities(f.options), /CRC|ZIP inventory failed/);
});

test('CLI arguments require explicit identities and reject unknown options', () => {
  assert.equal(hostCapabilityArguments(['--host-capabilities', 'a.zip', '--commit', 'abc']).zip, 'a.zip');
  assert.throws(() => hostCapabilityArguments(['--ignore-missing']), /Unknown option/);
});

test('missing receipts or commit fail closed', async t => {
  const f = await fixture(t);
  await assert.rejects(verifyReleaseHostCapabilities({...f.options, commit: undefined}), /required/);
  await assert.rejects(verifyReleaseHostCapabilities({...f.options, commit: 'HEAD'}), /full Git SHA/);
  await assert.rejects(verifyReleaseHostCapabilities({...f.options, pack: join(dirname(f.options.pack), 'missing')}), /ENOENT/);
});

const candidate = join(root, 'work/tabdepot-graydove-2.0.8.Xu6G60');
const oldZip = join(root, 'work/graydove-cws-gate-20261202/previous-submission.zip');
let available = true;
try { await access(join(candidate, 'opendesk-browser-production.zip')); await access(oldZip); } catch { available = false; }
test('retained real 2.0.8 candidate passes and old store 2.0.7 fails', {skip: !available}, async t => {
  const options = {zip: join(candidate, 'opendesk-browser-production.zip'), tool: join(candidate, 'tab-depot.opendesk-tool.json'),
    build: join(candidate, 'build-production.json'), pack: join(candidate, 'pack-production.json'),
    commit: '09ca846640858108f8bb701cd20b841fb235f724'};
  const result = await verifyReleaseHostCapabilities(options);
  assert.equal(result.zipSha256, 'd86efa7a5cf91a6bcebd92e14a2777d168766db8299b76e23a0167170bdff1bf');
  assert.equal(result.sourceInputsChecked, 884);
  assert.equal(result.repositorySourcesChecked, 317);
  await assert.rejects(verifyReleaseHostCapabilities({...options, zip: oldZip}), /ZIP file bytes differ/);
  // Reconcile all hashes to each mixed archive: the AST gate must still reject it.
  const dir = await mkdtemp(join(tmpdir(), 'release-host-mixed-'));
  t.after(() => rm(dir, {recursive: true, force: true}));
  for (const dependency of [swDependency, hostDependency]) {
    const build = JSON.parse(await readFile(options.build));
    build.sourceInputs = build.sourceInputs.filter(row => row.path !== dependency);
    await writeFile(join(dir, 'incomplete-build.json'), JSON.stringify(build));
    await assert.rejects(verifyReleaseHostCapabilities({...options, build: join(dir, 'incomplete-build.json')}),
      /repository module lacks source identity/);
  }
  for (const target of ['sw.js', 'ui/sidebar-tool-host.js']) {
    const archive = join(dir, 'mixed.zip');
    execFileSync('python3', ['-c',
      'import sys,zipfile\nwith zipfile.ZipFile(sys.argv[1]) as new, zipfile.ZipFile(sys.argv[2]) as old, zipfile.ZipFile(sys.argv[3],"w") as out:\n for p in new.namelist(): out.writestr(p,old.read(p) if p==sys.argv[4] else new.read(p))',
      options.zip, oldZip, archive, target]);
    const zip = inventory(archive), packageHash = sha(JSON.stringify(zip.files));
    const build = JSON.parse(await readFile(options.build));
    build.report.files = zip.files;
    build.report.packageHash = packageHash;
    Object.assign(build.bundleModules.find(row => row.target === target), zip.files.find(row => row.path === target));
    await writeFile(join(dir, 'build.json'), JSON.stringify(build));
    await writeFile(join(dir, 'pack.json'), JSON.stringify({status: 'passed', mode: 'production', edition: 'standard',
      packageHash, bytes: zip.bytes, zipSha256: zip.zipSha256}));
    await assert.rejects(verifyReleaseHostCapabilities({...options, zip: archive, build: join(dir, 'build.json'), pack: join(dir, 'pack.json')}),
      target === 'sw.js' ? /SW lacks/ : /sidebar lacks/);
  }
});
