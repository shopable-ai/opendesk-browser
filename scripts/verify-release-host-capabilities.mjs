// Offline release evidence only. This does not grant capabilities or prove Native execution.
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {inventory} from './pack-archive.mjs';
import {validateSidebarToolPackage, sidebarToolPackageHash, SIDEBAR_TOOL_FORMAT}
  from '../src/ui/sidebar-tools/package.js';

const {parse} = createRequire(import.meta.url)('acorn');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const prefix = 'projects/tab-depot/';
const contract = prefix + 'trusted/contract.js';
const service = prefix + 'trusted/service.js';
const adapter = prefix + 'trusted/tool-host.js';
const repositoryModule = row => typeof row.path === 'string' &&
  !row.path.startsWith('node_modules/') && !row.path.startsWith('virtual:');
const fail = message => { throw Error('E_RELEASE_HOST_CAPABILITIES: ' + message); };
const need = (condition, message) => { if (!condition) fail(message); };
const json = async path => JSON.parse(await readFile(path, 'utf8'));

function walk(node, visit, parents = []) {
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') {
    visit(node, parents);
    parents = [...parents, node];
  }
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) for (const child of value) walk(child, visit, parents);
    else if (value && typeof value === 'object') walk(value, visit, parents);
  }
}
const ast = bytes => parse(bytes.toString('utf8'), {ecmaVersion: 'latest', sourceType: 'module'});
const member = (node, name) => node?.type === 'ChainExpression' ? member(node.expression, name) :
  node?.type === 'MemberExpression' && (node.computed ? node.property.value === name : node.property.name === name);
function contains(node, predicate) {
  let found = false;
  walk(node, child => { if (predicate(child)) found = true; });
  return found;
}

// One cat-file batch reads the original committed bytes, independent of dirty working files.
function committedInputs(commit, inputs, cwd, graphPaths = []) {
  need(/^[a-f0-9]{40}$/.test(commit), 'commit must be a full Git SHA');
  const pinned = execFileSync('git', ['rev-parse', '--verify', commit + '^{commit}'], {cwd, encoding: 'utf8'}).trim();
  need(pinned === commit, 'commit identity mismatch');
  need(Array.isArray(inputs) && inputs.length > 0 && inputs.length <= 20000, 'missing sourceInputs');
  const paths = new Set();
  for (const row of inputs) {
    need(typeof row.path === 'string' && /^[\w./@+-]+$/.test(row.path) &&
      !row.path.startsWith('/') && !row.path.split('/').some(part => ['', '.', '..'].includes(part)) &&
      !paths.has(row.path) && Number.isSafeInteger(row.bytes) && row.bytes >= 0 &&
      /^[a-f0-9]{64}$/.test(row.sha256), 'invalid or duplicate source input: ' + row.path);
    paths.add(row.path);
  }
  // Reviewed project sources can live in the graph rather than sourceInputs.
  // Every selected repository graph node is read in this same batch.
  inputs = [...inputs, ...[...new Set(graphPaths)].filter(path => !paths.has(path)).map(path => ({path}))];
  need(inputs.every(row => typeof row.path === 'string' && /^[\w./@+-]+$/.test(row.path) &&
    !row.path.startsWith('/') && !row.path.split('/').some(part => ['', '.', '..'].includes(part))), 'invalid graph source path');
  const output = execFileSync('git', ['cat-file', '--batch'], {cwd,
    input: inputs.map(row => commit + ':' + row.path + '\n').join(''), maxBuffer: 256 * 1024 * 1024});
  const sources = new Map();
  let offset = 0;
  for (const row of inputs) {
    const end = output.indexOf(10, offset);
    const header = output.subarray(offset, end).toString();
    const match = /^([a-f0-9]+) blob (\d+)$/.exec(header);
    need(match, 'missing committed blob: ' + row.path);
    const length = Number(match[2]);
    offset = end + 1;
    const bytes = output.subarray(offset, offset + length);
    need(bytes.length === length && output[offset + length] === 10 &&
      (row.sha256 === undefined || (length === row.bytes && sha(bytes) === row.sha256)), 'sourceInputs drift: ' + row.path);
    sources.set(row.path, {bytes, blob: match[1], sha256: sha(bytes)});
    offset += length + 1;
  }
  need(offset === output.length, 'unexpected Git batch output');
  return sources;
}

// Deliberately bounded to the synchronous WXT entry shape: declarations,
// sequences, try blocks, direct IIFEs and lexically resolved function calls.
// Never search all function bodies for a matching name or treat a callback,
// conditional branch, catch block or unknown higher-order call as executed.
function executableCalls(program, visit) {
  const active = new Set();
  let budget = 100000;
  const lookup = (scope, name) => scope?.bindings.has(name) ? scope.bindings.get(name) :
    scope?.parent ? lookup(scope.parent, name) : null;
  const isFunction = node => ['FunctionExpression', 'ArrowFunctionExpression', 'FunctionDeclaration'].includes(node?.type);
  const bindNames = (node, scope) => {
    if (node?.type === 'Identifier') scope.bindings.set(node.name, {scope, initialized: false});
    else if (node?.type === 'RestElement') bindNames(node.argument, scope);
    else if (node?.type === 'AssignmentPattern') bindNames(node.left, scope);
    else if (node?.type === 'ObjectPattern') node.properties.forEach(property => bindNames(property.value ?? property.argument, scope));
    else if (node?.type === 'ArrayPattern') node.elements.forEach(element => bindNames(element, scope));
  };
  function uncertain(node, scope) {
    if (!node || isFunction(node)) return false;
    if (node.type === 'AssignmentExpression' || node.type === 'UpdateExpression') {
      const target = node.left ?? node.argument;
      walk(target, child => {
        if (child.type === 'Identifier') {
          const binding = lookup(scope, child.name);
          if (binding) binding.initialized = false;
        }
      });
    }
    let abrupt = ['ReturnStatement', 'ThrowStatement', 'BreakStatement', 'ContinueStatement'].includes(node.type);
    for (const value of Object.values(node)) {
      if (Array.isArray(value)) for (const child of value) abrupt = uncertain(child, scope) || abrupt;
      else if (value && typeof value === 'object') abrupt = uncertain(value, scope) || abrupt;
    }
    return abrupt;
  }
  function block(statements, parent, params = [], functionBody = false) {
    const scope = {parent, bindings: new Map()};
    params.forEach(param => bindNames(param, scope));
    // var declarations shadow for the whole function, even inside dead blocks.
    if (functionBody) {
      const hoist = node => {
        if (!node || isFunction(node)) return;
        if (node.type === 'VariableDeclaration' && node.kind === 'var') {
          node.declarations.forEach(declaration => bindNames(declaration.id, scope));
        }
        for (const value of Object.values(node)) {
          if (Array.isArray(value)) value.forEach(hoist);
          else if (value && typeof value === 'object') hoist(value);
        }
      };
      statements.forEach(hoist);
    }
    for (const node of statements) {
      if (node.type === 'FunctionDeclaration') scope.bindings.set(node.id.name, {node, scope, initialized: true});
      if (node.type === 'ClassDeclaration') bindNames(node.id, scope);
      if (node.type === 'VariableDeclaration') for (const declaration of node.declarations) bindNames(declaration.id, scope);
    }
    for (const node of statements) if (statement(node, scope)) return true;
    return false;
  }
  function expression(node, scope) {
    if (!node) return;
    need(--budget >= 0, 'AST execution budget exceeded');
    switch (node.type) {
      case 'SequenceExpression': node.expressions.forEach(child => expression(child, scope)); break;
      case 'UnaryExpression': case 'AwaitExpression': expression(node.argument, scope); break;
      case 'AssignmentExpression': {
        expression(node.right, scope);
        const binding = node.left.type === 'Identifier' && lookup(scope, node.left.name);
        if (binding) binding.initialized = false; // Reassignments cannot establish a callable alias.
        break;
      }
      case 'LogicalExpression': case 'BinaryExpression':
        expression(node.left, scope);
        if (node.type === 'BinaryExpression') expression(node.right, scope);
        break;
      case 'ConditionalExpression': expression(node.test, scope); break;
      case 'ObjectExpression': node.properties.forEach(property => {
        if (property.computed) expression(property.key, scope);
        if (property.type === 'Property' && property.kind === 'init') expression(property.value, scope);
      }); break;
      case 'ArrayExpression': node.elements.forEach(child => expression(child, scope)); break;
      case 'MemberExpression':
        expression(node.object, scope);
        if (node.computed) expression(node.property, scope);
        break;
      case 'CallExpression': {
        expression(node.callee, scope);
        node.arguments.forEach(child => expression(child, scope));
        visit(node, scope, lookup);
        const binding = node.callee.type === 'Identifier' && lookup(scope, node.callee.name);
        const fn = isFunction(node.callee) ? node.callee : binding?.initialized && binding.node;
        const closure = isFunction(node.callee) ? scope : binding?.scope;
        if (!isFunction(fn) || fn.async || fn.generator) break;
        need(!active.has(fn) && active.size < 32, 'unsupported recursive AST call path');
        active.add(fn);
        if (fn.body.type === 'BlockStatement') block(fn.body.body, closure, fn.params, true);
        else {
          const local = {parent: closure, bindings: new Map()};
          fn.params.forEach(param => bindNames(param, local));
          expression(fn.body, local);
        }
        active.delete(fn);
        break;
      }
    }
  }
  function statement(node, scope) {
    switch (node.type) {
      case 'ExpressionStatement': expression(node.expression, scope); break;
      case 'VariableDeclaration':
        for (const declaration of node.declarations) {
          expression(declaration.init, scope);
          if (declaration.id.type === 'Identifier') Object.assign(scope.bindings.get(declaration.id.name),
            {node: declaration.init, initialized: true});
        }
        break;
      case 'BlockStatement': return block(node.body, scope);
      case 'TryStatement': {
        const stopped = block(node.block.body, scope);
        if (node.handler) uncertain(node.handler.body, scope);
        return (node.finalizer && block(node.finalizer.body, scope)) || stopped;
      }
      case 'IfStatement': {
        expression(node.test, scope);
        const stopped = uncertain(node.consequent, scope);
        return uncertain(node.alternate, scope) || stopped;
      }
      case 'ForOfStatement': {
        // A bundled diagnostic table populates a set before WXT's entry call.
        // Only continue past a synchronous Object.values loop on a literal
        // table. The loop body cannot itself establish registration.
        const {left, right} = node;
        const id = left.declarations?.[0]?.id;
        const tableName = right.arguments?.[0];
        const binding = tableName?.type === 'Identifier' && lookup(scope, tableName.name);
        const table = binding?.initialized && binding.node;
        if (node.await || left.kind !== 'const' || left.declarations.length !== 1 || id?.type !== 'Identifier' ||
          right.type !== 'CallExpression' || right.callee.type !== 'MemberExpression' ||
          !member(right.callee, 'values') || right.callee.object.name !== 'Object' ||
          lookup(scope, 'Object') || right.arguments.length !== 1 || table?.type !== 'ObjectExpression' ||
          !table.properties.every(property => property.type === 'Property' && property.kind === 'init' &&
            !property.computed && property.value.type === 'Literal')) return true;
        const loop = {parent: scope, bindings: new Map()};
        bindNames(id, loop);
        return uncertain(node.body, loop);
      }
      case 'ForStatement': {
        // Rollup's bundled parser initializes fixed tables with a forward
        // length-bounded loop. Its body is never registration evidence.
        const index = node.test?.left;
        const update = node.update;
        if (node.test?.operator !== '<' || index?.type !== 'Identifier' || !member(node.test.right, 'length') ||
          !((update?.type === 'UpdateExpression' && update.operator === '++' && update.argument.name === index.name) ||
            (update?.type === 'AssignmentExpression' && update.operator === '+=' && update.left.name === index.name && update.right.value === 1))) return true;
        if (node.init?.type === 'VariableDeclaration') statement(node.init, scope);
        else expression(node.init, scope);
        return uncertain(node.body, scope);
      }
      case 'ReturnStatement': case 'ThrowStatement': expression(node.argument, scope); return true;
      case 'FunctionDeclaration': case 'ClassDeclaration': case 'EmptyStatement': break;
      default: return true; // Unsupported control flow cannot establish a later call.
    }
    return false;
  }
  block(program.body, null, [], true);
}

function checkBundleSyntax(sw, host, protocol) {
  let registered = false;
  executableCalls(ast(sw), node => {
    if (member(node.callee, 'addListener') && member(node.callee.object, 'onMessage')) {
      registered ||= contains(node.arguments[0], child => child.type === 'BinaryExpression' && ['!==', '==='].includes(child.operator) &&
        ((member(child.left, 'protocol') && child.right.value === protocol) ||
         (member(child.right, 'protocol') && child.left.value === protocol)));
    }
  });
  need(registered, 'SW lacks called protocol listener registration');
  let mounted = false;
  executableCalls(ast(host), (node, scope, lookup) => {
    if (!member(node.callee, 'defineProperty') || node.callee.object.name !== 'Object' ||
      lookup(scope, 'Object') || lookup(scope, 'globalThis') || node.arguments[0]?.name !== 'globalThis' ||
      node.arguments[1]?.value !== '__opendeskTrustedTabShelfUI') return;
    const value = node.arguments[2]?.properties?.find(property => property.key.name === 'value')?.value;
    const binding = value?.type === 'Identifier' && lookup(scope, value.name);
    const definition = value?.type === 'Identifier' ? binding?.initialized && binding.node : value;
    const object = definition?.type === 'CallExpression' && member(definition.callee, 'freeze') &&
      definition.callee.object.name === 'Object' && !lookup(binding?.scope ?? scope, 'Object') ? definition.arguments[0] : definition;
    const mount = object?.properties?.find(property => property.key.name === 'mount');
    mounted ||= !!object?.properties?.some(property => property.key.name === 'matches') &&
      contains(mount, child => child.type === 'CallExpression' && member(child.callee, 'sendMessage') &&
        child.arguments[0]?.properties?.some(property => property.key.name === 'protocol' && property.value.value === protocol));
  });
  need(mounted, 'sidebar lacks registered adapter with protocol sendMessage');
}

export async function verifyReleaseHostCapabilities({zip: archive, tool: toolPath, build: buildPath,
  pack: packPath, commit, source = root}) {
  need([archive, toolPath, buildPath, packPath, commit].every(value => typeof value === 'string' && value),
    'zip, tool, build, pack and commit are required');
  const [build, pack, rawTool] = await Promise.all([json(buildPath), json(packPath), json(toolPath)]);
  const tool = validateSidebarToolPackage(rawTool);
  need(tool.id === 'tab-shelf' && tool.format === SIDEBAR_TOOL_FORMAT &&
    same(tool.capabilities, ['tabs.shelf']), 'expected TabDepot tab-shelf v1 with exactly tabs.shelf');
  const zip = inventory(archive); // Existing CRC, duplicate/path and exact byte/hash inventory.
  need(zip.manifest.manifest_version === 3 && zip.manifest.background?.service_worker === 'sw.js' &&
    zip.edition?.edition === 'standard' && zip.marketChannel?.mode === 'production', 'expected Standard production SW archive');
  const packageHash = sha(JSON.stringify(zip.files));
  need(build.status === 'passed' && build.mode === 'production' && build.report?.status === 'passed' &&
    build.report.mode === 'production' && build.report.edition === 'standard' &&
    Array.isArray(build.sourceDriftDuringBuild) && build.sourceDriftDuringBuild.length === 0,
  'missing stable production build receipt');
  need(same(build.report.files, zip.files) && build.report.packageHash === packageHash &&
    same(build.report.builtinResources, zip.builtinResources), 'ZIP file bytes differ from build receipt');
  need(pack.status === 'passed' && pack.mode === 'production' && pack.edition === 'standard' &&
    pack.packageHash === packageHash && pack.zipSha256 === zip.zipSha256 && pack.bytes === zip.bytes,
  'ZIP identity differs from pack receipt');
  need(Array.isArray(build.bundleModules), 'missing bundle graph');
  need(Array.isArray(build.sourceInputs) && build.sourceInputs.length > 0, 'missing sourceInputs');
  const targetGraphs = build.bundleModules.filter(row => ['sw.js', 'ui/sidebar-tool-host.js'].includes(row.target));
  const graphPaths = targetGraphs.flatMap(row => Array.isArray(row.modules) ?
    row.modules.filter(repositoryModule).map(module => module.path) : []);
  const inputPaths = new Set(build.sourceInputs?.map(row => row.path));
  for (const graph of targetGraphs) for (const module of graph.modules ?? []) {
    need(typeof module.path === 'string', 'invalid module path');
    if (repositoryModule(module)) need(inputPaths.has(module.path) || /^[a-f0-9]{40}$/.test(module.reviewedFirstPartyBlob),
      'repository module lacks source identity: ' + graph.target + ':' + module.path);
  }
  const sources = committedInputs(commit, build.sourceInputs, source, graphPaths);
  const get = path => { need(sources.has(path), 'required source input missing: ' + path); return sources.get(path); };
  const manifest = JSON.parse(get('manifest.json').bytes);
  need(['name', 'short_name', 'version', 'version_name'].every(field => zip.manifest[field] === manifest[field]),
    'ZIP release identity differs from committed manifest');
  const constants = new Map();
  walk(ast(get(contract).bytes), node => {
    if (node.type === 'VariableDeclarator' && node.init?.type === 'Literal') constants.set(node.id.name, node.init.value);
  });
  need(constants.get('TAB_SHELF_ID') === tool.id && constants.get('TAB_SHELF_CAPABILITY') === tool.capabilities[0] &&
    constants.get('TAB_SHELF_PROTOCOL') === 'opendesk.tab-shelf.v1', 'shared contract identity mismatch');
  // The native adapter compares these exact package sources before taking ownership.
  for (const [field, path] of [['html', 'compatibility.html'], ['css', 'style.css'], ['js', 'compatibility.js']]) {
    need(tool[field] === get(prefix + 'src/' + path).bytes.toString('utf8'), 'tool adapter identity mismatch: ' + field);
  }
  need(Array.isArray(build.bundleModules) && new Set(build.bundleModules.map(row => row.target)).size === build.bundleModules.length,
    'missing or duplicate bundle graph');
  const bundles = [];
  for (const [target, required] of [
    ['sw.js', [service, contract, 'src/sw.js', 'src/entrypoints/background.js']],
    ['ui/sidebar-tool-host.js', [adapter, contract, 'src/entrypoints/sidebar-tool-host.js']],
  ]) {
    const bundle = build.bundleModules.find(row => row.target === target);
    const output = zip.files.find(row => row.path === target);
    need(bundle && output && bundle.bytes === output.bytes && bundle.sha256 === output.sha256,
      'bundle hash/bytes differ from ZIP: ' + target);
    need(Array.isArray(bundle.modules) && new Set(bundle.modules.map(row => row.path)).size === bundle.modules.length,
      'missing or duplicate module graph: ' + target);
    for (const path of required) {
      const module = bundle.modules.find(row => row.path === path);
      need(module && module.renderedLength > 0, 'required module absent: ' + target + ':' + path);
      const input = get(path);
      need(!module.reviewedFirstPartyBlob || module.reviewedFirstPartyBlob === input.blob,
        'required module absent or source identity differs: ' + target + ':' + path);
    }
    for (const module of bundle.modules.filter(repositoryModule)) {
      need(!module.reviewedFirstPartyBlob || module.reviewedFirstPartyBlob === get(module.path).blob,
        'reviewed project source identity differs: ' + module.path);
    }
    bundles.push({target, bytes: bundle.bytes, sha256: bundle.sha256, required});
  }
  // Read just the two fixed bundles, and rebind these bytes to the inventory snapshot.
  const payload = JSON.parse(execFileSync('python3', ['-c',
    'import zipfile,json,sys,base64\nwith zipfile.ZipFile(sys.argv[1]) as z: print(json.dumps([base64.b64encode(z.read(p)).decode() for p in sys.argv[2:]]))',
    resolve(archive), ...bundles.map(row => row.target)], {encoding: 'utf8', maxBuffer: 16 * 1024 * 1024}));
  const bytes = payload.map((encoded, index) => {
    const raw = Buffer.from(encoded, 'base64');
    need(raw.length === bundles[index].bytes && sha(raw) === bundles[index].sha256, 'ZIP changed during verification');
    return raw;
  });
  checkBundleSyntax(...bytes, constants.get('TAB_SHELF_PROTOCOL'));
  return {status: 'passed', check: 'RELEASE_HOST_CAPABILITIES', evidence: 'PACKAGE/BUILD closure',
    native: 'NOT_TESTED', commit, version: zip.manifest.version, zipSha256: zip.zipSha256,
    bytes: zip.bytes, packageHash, sourceInputsChecked: build.sourceInputs.length,
    repositorySourcesChecked: new Set(graphPaths).size,
    projectSources: [...new Set(graphPaths)].filter(path => path.startsWith(prefix))
      .map(path => ({path, sha256: get(path).sha256, blob: get(path).blob})),
    tool: {id: tool.id, format: tool.format, version: tool.version, capabilities: tool.capabilities,
      packageHash: await sidebarToolPackageHash(tool)}, bundles};
}

export function hostCapabilityArguments(args) {
  const {values} = parseArgs({args, options: Object.fromEntries(
    ['host-capabilities', 'tool', 'build', 'pack', 'commit'].map(name => [name, {type: 'string'}])), strict: true});
  return {zip: values['host-capabilities'], tool: values.tool, build: values.build, pack: values.pack, commit: values.commit};
}
