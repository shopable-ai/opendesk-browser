import {canonical,invariant} from '../platform/protocol.js';
import {BUILTIN_ABI} from './runtime-contract.js';

// Exact Page rebuilds reviewed for the transition from the full author catalog
// to the default-library installer catalog. The loader checks the original
// bytes of each asset against the current packaged resource manifest first.
const beforeManifestRename={
  catalogSha256:'085e98aaa50e60a734671ec3e99b16cd909bc5336dd6f7585a8be9ae0e394c0f',
  bundleSha256:'332a21665293c2988e201d304c4018184e15c2502516b18490dff72d002cfceb'
};
const afterManifestRename={
  catalogSha256:'fbfe268a29787fe25480d3e788ad001ad1515880ac0dee1dbf984561336155dd',
  bundleSha256:'302fde4fb0c3a7cf07352e00452bb15ebf5caa8d30274ebe0a30bf33d01e2860'
};
const developmentPageBundles=[beforeManifestRename,afterManifestRename,
  {catalogSha256:afterManifestRename.catalogSha256,
    bundleSha256:'e5763a376f28cc7c66b3431c03fc4252e1a3263e4a9fc8e6995365e7888d0f0a'},
  {catalogSha256:afterManifestRename.catalogSha256,
    bundleSha256:'65b663ed4d241aa52cf77e55b228a377e81532a32f24f0daeb33275c4a461c58'}];
const productionPageBundles=[
  // GrayDove 2.0.8 and 2.0.9 shipped these first two identities in Ego.
  {catalogSha256:afterManifestRename.catalogSha256,
    bundleSha256:'cd21c8594c918b695f4211fc3c1610c9327f89291b13a5938159f5e798c867ad'},
  {catalogSha256:afterManifestRename.catalogSha256,
    bundleSha256:'b646b9a27ffa427f0083d6a0ed2a81cae7e76ac03e5c3799142c069ae7778246'},
  {catalogSha256:afterManifestRename.catalogSha256,
    bundleSha256:'c77805a9926bcaf70c9bbebead6e4913c4b95bca00db4698f415c80a39a46063'}];

export function samePageBuiltinCatalog(expected,current) {
  return expected===current||
    (expected===beforeManifestRename.catalogSha256&&current===afterManifestRename.catalogSha256)||
    (expected===afterManifestRename.catalogSha256&&current===beforeManifestRename.catalogSha256);
}

function samePageBuiltinBundle(expected,current) {
  if(expected.bundleSha256===current.bundleSha256)return true;
  const matches=(identity,known)=>identity.catalogSha256===known.catalogSha256&&identity.bundleSha256===known.bundleSha256;
  return [developmentPageBundles,productionPageBundles].some(bundles=>
    bundles.some(known=>matches(expected,known))&&bundles.some(known=>matches(current,known)));
}

// Only trusted loaders/receipts supply these fields; never user return values.
export function builtinIdentity(asset) {
  return {abi:asset?.abi??asset?.builtinAbi,
    catalogSha256:asset?.catalogSha256??asset?.builtinCatalogSha256,
    bundleSha256:asset?.sha256??asset?.builtinBundleSha256};
}
export function assertBuiltinIdentity(expected,current) {
  invariant(expected?.abi===BUILTIN_ABI&&current?.abi===BUILTIN_ABI&&
    /^[a-f0-9]{64}$/.test(expected.catalogSha256)&&
    /^[a-f0-9]{64}$/.test(expected.bundleSha256)&&
    canonical(expected)===canonical(current),
    'E_BUILTIN_VERSION_UNAVAILABLE',
    '内置运行时已改变或旧版本未记录身份；请对同一固定程序包重新验证');
}

// Apply reviewed rebuild equivalence only when comparing Page runtimes.
// Installation records must still match the frozen candidate exactly.
export function assertPageBuiltinIdentity(expected,current) {
  if(expected&&current&&samePageBuiltinCatalog(expected.catalogSha256,current.catalogSha256)&&
    samePageBuiltinBundle(expected,current))
    current={...current,catalogSha256:expected.catalogSha256,bundleSha256:expected.bundleSha256};
  assertBuiltinIdentity(expected,current);
}
