import {createHash} from 'node:crypto';

// FingerprintJS 5.3.0 encodes some CSS selectors in getFilters(). Keep their
// decoded values in the shipped source so reviewers can inspect the full list.
const upstreamHash = 'b3001feeb73f21d3879b96c1950e717b1adf3231714d1552718552fce7df7df3';
const upstreamModule = /\/node_modules\/@fingerprintjs\/fingerprintjs\/dist\/fp\.esm\.js$/;

export function transformPinnedFingerprintJsSource(code, id) {
  const modulePath = id.split('?')[0].replaceAll('\\', '/');
  if (!upstreamModule.test(modulePath)) return null;
  if (createHash('sha256').update(code).digest('hex') !== upstreamHash) {
    throw new Error('Pinned FingerprintJS source changed; review getFilters() before packaging');
  }

  const readable = code
    .replace(/^ \* The "inappropriate" selectors are obfuscated\..*\n/m, '')
    .replace(/^    const fromB64 = atob;[^\n]*\n/m, '')
    .replace(/\bfromB64\(('[A-Za-z0-9+/=]+'(?:\s*\+\s*'[A-Za-z0-9+/=]+')*)\)/g,
      (_, literals) => JSON.stringify(atob(literals.match(/'([^']+)'/g).map(part => part.slice(1, -1)).join(''))));
  if (/\b(?:atob|fromB64)\b/.test(readable)) {
    throw new Error('FingerprintJS selector decoding was not fully removed');
  }
  return readable;
}
