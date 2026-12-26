import assert from 'node:assert/strict';
import {readFile, realpath, access} from 'node:fs/promises';
import path from 'node:path';
import {packageFingerprint} from '../../../../scripts/verify-package.mjs';
import {LAUNCHER} from '../../../../tests/framework/k5-sdk-native-launcher.mjs';
import {validateDocumentCommand, declaredDocumentSubscription} from '../../../../src/page-events/document-command.js';
import {verifySidebarToolPackageWithHash} from '../../../../src/ui/sidebar-tools/package.js';

export const root = path.resolve(import.meta.dirname, '../../../..');
export const output = path.join(root, 'artifacts/webflow-e3-20261225/driver');
export const binary = path.join(root, 'tests/.cache/m5-browsers/154.0.8037.92/chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing');
const json = async filename => JSON.parse(await readFile(filename, 'utf8'));
export const task = {taskId: 'chatgpt.conversation.create', version: '0.2.3', enabled: true,
  scriptId: 'task:chatgpt.conversation.create:0.2.3', manifestHash: 'fb95e65808513aa3116cdeb7f6e87a4414a344721fe6e2e3dd3a9c045674c20b',
  contentHash: '05555aaad0ad9a6bccd2aae7b67490576c7215e106d13670d847b1a1000f341c'};
export async function fixtures() {
  const packages = [];
  for (const number of [1, 2, 3]) {
    const file = path.join(import.meta.dirname, 's' + number + '.opendesk-tool.json');
    const {tool, packageHash} = await verifySidebarToolPackageWithHash(await json(file));
    validateDocumentCommand(tool);
    assert.equal(tool.id, 'webflow-e3-s' + number);
    assert.equal(tool.format, 'opendesk.sidebar-tool.v2');
    assert.deepEqual(tool.capabilities, ['storage.local']);
    assert.deepEqual(declaredDocumentSubscription(tool), {subscriptionId: 'documentFact', action: 'counter.increment.v1',
      subscription: {kind: 'fact', site: 'https://chatgpt.com', adapter: 'chatgpt', event: 'request.reviewable', protocol: 'request.reviewable.v1'}});
    packages.push({file, tool, packageHash});
  }
  assert.equal(new Set(packages.map(p => p.packageHash)).size, 3);
  return packages;
}
export async function preflight(input) {
  assert.equal(process.cwd(), root, 'run from the repository root');
  assert.ok(input, 'expected <isolated snapshot>/dist/production-developer');
  const extension = await realpath(input);
  const snapshot = path.resolve(extension, '../..');
  assert.equal(extension, path.join(snapshot, 'dist/production-developer'));
  assert.ok(snapshot !== root && !snapshot.includes('/webflow-01a26b56/') && !extension.includes(','), 'isolated E3 snapshot only');
  await Promise.all([access(binary), access(LAUNCHER)]);
  const evidence = path.join(snapshot, 'docs/framework/evidence/wxt/builds');
  const receipt = await json(path.join(evidence, 'build-production-developer.json'));
  const latest = await json(path.join(evidence, 'build-production-developer-latest.json'));
  assert.equal(await realpath(receipt.cwd), snapshot);
  assert.equal(receipt.status, 'passed');
  assert.equal(receipt.mode, 'production');
  assert.equal(receipt.report.status, 'passed');
  assert.equal(receipt.report.edition, 'developer');
  assert.deepEqual(receipt.sourceDriftDuringBuild, []);
  assert.equal(latest.attemptId, receipt.attemptId);
  assert.equal(latest.status, 'passed');
  const {packageHash, files} = await packageFingerprint(extension);
  assert.equal(packageHash, receipt.report.packageHash);
  assert.equal(packageHash, latest.packageHash);
  const edition = await json(path.join(extension, 'framework/browser-edition.json'));
  assert.equal(edition.edition, 'developer');
  const webflow = await verifySidebarToolPackageWithHash(await json(path.join(extension, 'official-tools/webflow/webflow.opendesk-tool.json')));
  const names = ['sw.js', 'ui/tool-shell.js', 'ui/sidebar-tool-host.js', 'agents/chatgpt-fixed-bridge.js', 'manifest.json'];
  const hashes = Object.fromEntries(names.map(name => [name, files.find(f => f.path === name).sha256]));
  const packages = await fixtures();
  const info = {extension, packageHash, edition, attemptId: latest.attemptId, hashes, webflow: {
    version: webflow.tool.version, packageHash: webflow.packageHash}, packages: packages.map(p => ({id: p.tool.id, packageHash: p.packageHash}))};
  return {extension, info, packages};
}
