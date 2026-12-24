/**
 * Converts mono audio to another sample rate by averaging the input samples
 * that fall inside each output sample (a simple anti-aliasing filter).
 */
export function resample(input: Float32Array, fromRate: number, toRate: number): Float32Array {
  if (fromRate === toRate) return input.slice();
  if (fromRate <= 0 || toRate <= 0) throw new RangeError('Sample rates must be positive');
  const ratio = fromRate / toRate;
  const outLength = Math.floor(input.length / ratio);
  const out = new Float32Array(outLength);
  for (let o = 0; o < outLength; o++) {
    const start = o * ratio;
    const end = start + ratio;
    let sum = 0;
    let weight = 0;
    for (let i = Math.floor(start); i < end && i < input.length; i++) {
      const overlap = Math.min(end, i + 1) - Math.max(start, i);
      if (overlap <= 0) continue;
      sum += input[i] * overlap;
      weight += overlap;
    }
    out[o] = weight > 0 ? sum / weight : 0;
  }
  return out;
}
