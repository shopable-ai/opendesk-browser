// Maintenance-only reproduction of the FingerprintJS classic asset submitted in GrayDove 2.0.5.
// Run from the repository using a clean install of the historical source and a fresh output directory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname, join, resolve} from 'node:path';

const [historicalSource, outputDirectory] = process.argv.slice(2);
assert(historicalSource && outputDirectory, 'Usage: node docs/release/greydove/reproduce-fingerprintjs.mjs <historical-source> <empty-output-directory>');
const source = resolve(historicalSource);
const output = resolve(outputDirectory);
const upstreamPackage = '@fingerprintjs/fingerprintjs';
const require = createRequire(join(source, 'package.json'));
const lock = require('./package-lock.json').packages;
const upstreamLock = lock['node_modules/' + upstreamPackage];
assert.equal(upstreamLock.version, '5.3.0');
assert.equal(upstreamLock.integrity, 'sha512-goxeuSCF/LR8E/lcsCh/YTjhlFW7AOhj4A9RQ5GHpBOKwkX/OG3z8mY5ADR1xGVRB5bSEJB66WNh5eBwehx2nQ==');
assert.equal(require('esbuild/package.json').version, '0.28.2');
const {parse} = require('acorn');
const {build} = require('esbuild');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

function nodes(node, predicate) {
  if (!node || typeof node !== 'object') return [];
  return [...(predicate(node) ? [node] : []), ...Object.values(node).flatMap(child =>
    Array.isArray(child) ? child.flatMap(value => nodes(value, predicate)) : nodes(child, predicate))];
}

function staticString(node) {
  if (node.type === 'Literal' && typeof node.value === 'string') return node.value;
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked;
  assert.ok(node.type === 'BinaryExpression' && node.operator === '+');
  return staticString(node.left) + staticString(node.right);
}

function filterData(code, mode = 'script', record = () => {}) {
  const ast = parse(code, {ecmaVersion: 'latest', sourceType: mode});
  const named = (node, name) => node?.name === name || node?.value === name;
  const [table, ...others] = nodes(ast, node => node.type === 'ObjectExpression' &&
    node.properties.some(prop => named(prop.key, 'abpIndo')) &&
    node.properties.some(prop => named(prop.key, 'webAnnoyancesUltralist')));
  assert.ok(table && others.length === 0, 'Expected one upstream filter table');
  let encodedCount = 0;
  let decoder;
  const rows = Object.fromEntries(table.properties.map(prop => {
    assert.equal(prop.value.type, 'ArrayExpression');
    return [prop.key.name ?? prop.key.value, prop.value.elements.map(element => {
      if (element.type === 'Literal' && typeof element.value === 'string') return element.value;
      assert.equal(element.type, 'CallExpression');
      assert.equal(element.callee.type, 'Identifier');
      assert.equal(element.arguments.length, 1);
      const value = staticString(element.arguments[0]);
      assert.match(value, /^[A-Za-z0-9+/]+={0,2}$/);
      decoder ??= element.callee.name;
      assert.equal(element.callee.name, decoder);
      encodedCount++;
      const selector = atob(value);
      record({start: element.start, end: element.end, selector});
      return selector;
    })];
  }));
  if (decoder) assert.equal(nodes(ast, node => node.type === 'VariableDeclarator' &&
    named(node.id, decoder) && named(node.init, 'atob')).length, 1);
  return {rows, encodedCount};
}

const upstreamRoot = join(source, 'node_modules', upstreamPackage);
const upstreamPath = join(upstreamRoot, 'dist/fp.esm.js');
const upstream = readFileSync(upstreamPath, 'utf8');
const license = readFileSync(join(upstreamRoot, 'LICENSE'));
assert.equal(sha256(upstream), 'b3001feeb73f21d3879b96c1950e717b1adf3231714d1552718552fce7df7df3');
const encodedSelectors = [];
const lockedFilters = filterData(upstream, 'module', row => encodedSelectors.push(row));
const groups = Object.values(lockedFilters.rows);
assert.equal(groups.length, 45);
assert.equal(groups.flat().length, 205);
const decoded = encodedSelectors.length;
const readable = encodedSelectors.toReversed().reduce((code, {start, end, selector}) =>
  code.slice(0, start) + JSON.stringify(selector) + code.slice(end), upstream)
  .replace(' * The "inappropriate" selectors are obfuscated. See https://github.com/fingerprintjs/fingerprintjs/issues/734.',
    ' * The CSS selectors are stored as plain text for Chrome Web Store code review.')
  .replace(/^    const fromB64 = atob;[^\n]*\n/m, '');
assert.equal(decoded, 100);
assert.equal(JSON.stringify(filterData(readable, 'module').rows), JSON.stringify(lockedFilters.rows));
assert.doesNotMatch(readable, /\b(?:atob|fromB64)\b/);

const facade = join(source, 'src/libs/packages/fingerprintjs.js');
const result = await build({
  stdin: {
    contents: "import {installPageFingerprintJS} from './fingerprintjs.js';\ninstallPageFingerprintJS(globalThis);",
    resolveDir: dirname(facade), sourcefile: 'fingerprint-entry.js',
  },
  bundle: true, write: false, platform: 'browser', target: 'es2022', format: 'iife',
  minify: false, legalComments: 'inline', logLevel: 'silent',
  plugins: [{name: 'readable-fingerprintjs-upstream', setup(builder) {
    builder.onResolve({filter: /^@fingerprintjs\/fingerprintjs$/}, () => ({path: upstreamPath}));
    builder.onLoad({filter: /[/\\]fp\.esm\.js$/}, ({path}) => {
      assert.equal(path, upstreamPath);
      return {contents: readable, loader: 'js'};
    });
  }}],
});
const compiled = result.outputFiles[0].text
  .replace(/^\(\(\) => \{/, 'var OpenDeskFingerprintJSBundle = function () {\n  "use strict";')
  .replace(/\}\)\(\);\n$/, '}();\n')
  .replace(/^\s*\/\/ .*?node_modules\/.*\/fp\.esm\.js\r?\n/m, '  // FingerprintJS 5.3.0 (MIT); CSS filter selectors are readable literals.\n')
  .replace(/^  \/\/ .*?\/src\/libs\/packages\/fingerprint(js|-entry)\.js$/gm, (_, key) =>
    key === 'js' ? '  // GrayDove page-only facade.' : '  // GrayDove bundled entry.');
assert.match(compiled, /function getFilters\(/);
assert.doesNotMatch(compiled, /\b(?:atob|fromB64)\b/);
assert.equal(JSON.stringify(filterData(compiled).rows), JSON.stringify(lockedFilters.rows));
assert.equal(sha256(compiled), '386b8580574061dfa38ab8076a583e4d9cd9b23574ca33652aa222b623e331b8');
assert.equal(sha256(license), 'b7eeaf845cbd307fbabdde266a01c632ab9ca30d08355dbfc7acc463b5ea8ee9');
writeFileSync(join(output, 'fingerprintjs.js'), compiled, {flag: 'wx'});
writeFileSync(join(output, 'LICENSE.txt'), license, {flag: 'wx'});
console.log(JSON.stringify({scriptSha256: sha256(compiled), licenseSha256: sha256(license), decoded, groups: groups.length, selectors: groups.flat().length}));
