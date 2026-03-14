/** Exponential moving average: alpha closer to 1 = more smoothing */
export function ema(current: number, next: number, alpha = 0.1): number {
  return current * (1 - alpha) + next * alpha;
}

/** Weighted sum of chroma frames with exponential decay by age */
export function weightedChromaSum(
  frames: Float32Array[],
  decay = 0.95
): Float32Array {
  const result = new Float32Array(12);
  const n = frames.length;
  for (let k = 0; k < n; k++) {
    const age = n - 1 - k; // 0 = most recent
    const weight = Math.pow(decay, age);
    for (let i = 0; i < 12; i++) {
      result[i] += weight * frames[k][i];
    }
  }
  return result;
}

/** Normalize array to 0–1 range */
export function normalize(arr: Float32Array): Float32Array {
  const max = Math.max(...arr);
  if (max === 0) return new Float32Array(arr.length);
  return arr.map((v) => v / max) as Float32Array;
}
