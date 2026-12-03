import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtemp, mkdir, writeFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

test('release path references pass while retired product text on the same line is rejected', async t => {
  const root = await mkdtemp(join(tmpdir(), 'graydove-brand-'));
  t.after(() => rm(root, {recursive: true, force: true}));
  execFileSync('git', ['init', '--quiet', root]);
  await mkdir(join(root, 'scripts'));
  await mkdir(join(root, 'src'));
  const audit = fileURLToPath(new URL('../../scripts/check-brand-spelling.mjs', import.meta.url));
  const path = 'docs/release/' + 'grey' + 'dove/required-host-capabilities.json';
  await writeFile(join(root, 'scripts/release.js'), `export const declaration = '${path}';\n`);
  await writeFile(join(root, 'src/README.md'), `See ${path} for GrayDove.\n`);
  const run = () => spawnSync(process.execPath, [audit], {cwd: root, encoding: 'utf8'});
  const valid = run();
  assert.equal(valid.status, 0, valid.stdout + valid.stderr);
  await writeFile(join(root, 'src/README.md'), `See ${path} for ${'Grey' + 'Dove'}.\n`);
  const invalid = run();
  assert.equal(invalid.status, 1, invalid.stdout + invalid.stderr);
  assert.match(invalid.stderr, /src\/README\.md:1:/);
});
