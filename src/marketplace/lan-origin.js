export const MAX_MARKET_CHANNEL_BYTES = 128 * 1024;

export function isPrivateMarketOrigin(url) {
  if (!url || url.protocol !== 'http:' || url.port === '0' || url.username || url.password) return false;
  if (/^\[f[cd][\da-f]{2}:/.test(url.hostname)) return true; // IPv6 unique-local (fc00::/7).
  if (!/^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) return false;
  const parts = url.hostname.split('.').map(Number);
  if (parts.length !== 4 || parts.some(part => !Number.isInteger(part) || part < 0 || part > 255)) return false;
  const [first, second] = parts;
  return first === 10 || (first === 172 && second >= 16 && second <= 31) || (first === 192 && second === 168);
}

export function isLoopbackMarketOrigin(url) {
  return Boolean(url && url.protocol === 'http:' && url.port !== '0' && !url.username && !url.password &&
    (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.hostname === '[::1]'));
}

export function isDevelopmentMarketOrigin(url) {
  return Boolean(url && url.pathname === '/' && !url.search && !url.hash &&
    (isLoopbackMarketOrigin(url) || isPrivateMarketOrigin(url)));
}

export function isProductionMarketOrigin(url) {
  if (!url || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return false;
  return url.protocol === 'https:' || isDevelopmentMarketOrigin(url);
}

export function isApprovedMarketOrigin(origin, policy) {
  if (typeof origin !== 'string' || !origin || origin === 'null' || origin.length > 200 || !policy?.enabled) return false;
  let url;
  try { url = new URL(origin); } catch { return false; }
  if (url.origin !== origin || url.username || url.password || url.pathname !== '/' || url.search || url.hash) return false;
  if (policy.mode === 'development') return isDevelopmentMarketOrigin(url);
  return policy.mode === 'production' && isProductionMarketOrigin(url);
}
