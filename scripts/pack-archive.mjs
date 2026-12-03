import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

export const zipTool = fileURLToPath(new URL('./zip-package.py', import.meta.url));

export function inventory(archive) {
  return JSON.parse(execFileSync('python3', [zipTool, '--inventory', resolve(archive)], {
    encoding: 'utf8', maxBuffer: 16 * 1024 * 1024,
  }));
}

export function assertFingerprintJsResources(files, builtinResources, pin) {
  if (pin?.origin !== 'vendor' || pin.license !== 'MIT' || !pin.version ||
      !Number.isSafeInteger(pin.bytes) || pin.bytes < 1 ||
      ![pin.sha256, pin.licenseSha256].every(hash => /^[a-f0-9]{64}$/.test(hash ?? ''))) {
    throw new Error('Missing fixed FingerprintJS source and MIT license identity');
  }
  const locked = [
    {path: pin.output, bytes: pin.bytes, sha256: pin.sha256},
    {path: pin.licensePath, sha256: pin.licenseSha256},
  ];
  const [script, license] = locked.map(expected => {
    const actual = files.find(row => row.path === expected.path);
    if (!actual || actual.sha256 !== expected.sha256 ||
        (expected.bytes !== undefined && actual.bytes !== expected.bytes)) {
      throw new Error('Locked FingerprintJS asset hash or size mismatch: ' + expected.path);
    }
    const entries = builtinResources?.resources?.filter(row => row.path === expected.path);
    if (entries?.length !== 1 || entries[0].sha256 !== actual.sha256 || entries[0].bytes !== actual.bytes) {
      throw new Error('Built-in resource manifest differs from FingerprintJS asset: ' + expected.path);
    }
    return actual;
  });
  return {version: pin.version, script, license};
}
