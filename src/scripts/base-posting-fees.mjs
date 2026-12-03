// One blob consumes 131,072 blob gas under EIP-4844.
/**
 * @param {{gas: bigint, base: bigint, effective: bigint, blobs: bigint, blobFee: bigint}} inputs
 */
export function postingFees({ gas, base, effective, blobs, blobFee }) {
  if (effective < base) {
    throw new RangeError('Effective execution price must be at least the execution base fee.');
  }
  const burn = gas * base;
  const tip = gas * (effective - base);
  const blobBurn = blobs * 131072n * blobFee;
  return { burn, tip, blobBurn, total: burn + tip + blobBurn };
}
