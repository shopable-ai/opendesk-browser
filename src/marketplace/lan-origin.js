export const MAX_MARKET_CHANNEL_BYTES = 128 * 1024;

// Callers also require the exact serialized origin. Only explicitly ported
// RFC 1918 IPv4 addresses are available to an offline-pinned LAN build.
export function isPrivateMarketOrigin(url) {
  if (url.protocol !== 'http:' || !url.port || !/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) return false;
  const [first, second] = url.hostname.split('.').map(Number);
  return first === 10 || first === 172 && second >= 16 && second <= 31 || first === 192 && second === 168;
}
