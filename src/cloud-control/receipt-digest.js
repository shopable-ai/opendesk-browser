import {decodeValue} from '../platform/page-port/codec.js';
import {canonical,digestUtf8} from '../platform/protocol.js';

// A result value can be 12 levels deep before the codec wraps it in tagged
// objects and entry arrays. Each object adds three JSON levels, plus the
// result/valueWire envelope and the deepest node's tag or primitive value.
const receiptDepth = 2 + 3 * 12 + 1;

export function canonicalCloudReceipt(body) {
  try {
    // Keep existing digests and payload compatibility for accepted receipts.
    return canonical(body);
  } catch (error) {
    if (error.code !== 'E_SCHEMA' || body?.result?.visibility !== 'full' ||
      !Object.hasOwn(body.result, 'valueWire')) throw error;
  }
  // Only the typed value may use the larger JSON depth. Keep the original
  // limit for the receipt envelope, revision, error and binding metadata.
  canonical({...body, result:{...body.result, valueWire:null}});
  decodeValue(body.result.valueWire);
  return canonical(body, {maxDepth:receiptDepth});
}

export function digestCloudReceipt(body) {
  return digestUtf8(canonicalCloudReceipt(body));
}
