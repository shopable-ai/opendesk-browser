import {canonical,invariant} from '../platform/protocol.js';
import {BUILTIN_ABI} from './runtime-contract.js';

const sha256Pattern=/^[a-f0-9]{64}$/;

function hasValidBuiltinIdentity(identity) {
  return Boolean(identity)&&typeof identity==='object'&&!Array.isArray(identity)&&
    identity.abi===BUILTIN_ABI&&
    sha256Pattern.test(identity.catalogSha256)&&
    sha256Pattern.test(identity.bundleSha256);
}

// Only trusted loaders/receipts supply these fields; never user return values.
export function builtinIdentity(asset) {
  return {abi:asset?.abi??asset?.builtinAbi,
    catalogSha256:asset?.catalogSha256??asset?.builtinCatalogSha256,
    bundleSha256:asset?.sha256??asset?.builtinBundleSha256};
}

// Strict exact identity check: used for intra-snapshot consistency
// (row.builtinIdentity === candidate.builtinIdentity) and same-session
// verification/run/preparation bindings.
export function assertBuiltinIdentity(expected,current) {
  invariant(hasValidBuiltinIdentity(expected)&&hasValidBuiltinIdentity(current)&&
    canonical(expected)===canonical(current),
    'E_BUILTIN_VERSION_UNAVAILABLE',
    '内置运行时已改变或旧版本未记录身份；请对同一固定程序包重新验证');
}

// Cross-extension-version runtime compatibility admission (Page & Controller):
// Gate strictly on the explicit breaking-change contract (BUILTIN_ABI) while
// requiring and retaining 64-hex catalogSha256 and bundleSha256 audit digests.
// Current extension package byte integrity is enforced independently by
// libs/loader.js against libs/builtin-resources.json and compileLockedPageSource.
export function assertCompatibleBuiltinIdentity(expected,current) {
  if(hasValidBuiltinIdentity(expected)&&hasValidBuiltinIdentity(current))
    current={...current,catalogSha256:expected.catalogSha256,bundleSha256:expected.bundleSha256};
  assertBuiltinIdentity(expected,current);
}

export const assertPageBuiltinIdentity=assertCompatibleBuiltinIdentity;
export const assertControllerBuiltinIdentity=assertCompatibleBuiltinIdentity;
