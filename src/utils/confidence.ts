/**
 * Returns a 0–100 confidence score based on how much the top candidate
 * dominates over the second-best.
 */
export function scaleConfidence(topScore: number, secondScore: number): number {
  if (topScore <= 0) return 0;
  return Math.round(((topScore - secondScore) / topScore) * 100);
}

/**
 * Returns a 0–100 confidence for BPM based on how many onset votes
 * converged on the winning bin.
 */
export function bpmConfidence(peakVotes: number, totalVotes: number): number {
  if (totalVotes === 0) return 0;
  return Math.round((peakVotes / totalVotes) * 100);
}
