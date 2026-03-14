import { Scale, Note } from 'tonal';
import { weightedChromaSum, normalize } from '../utils/smoothing';
import { chromaIndexToName } from '../utils/pitchClasses';
import { scaleConfidence } from '../utils/confidence';

const BUFFER_SIZE = 20;     // ~2 seconds at 93ms/frame
const DECAY = 0.95;
const THRESHOLD = 0.15;

export interface ScaleCandidate {
  name: string;
  score: number;
  confidence: number;
}

export class ScaleDetector {
  private frameBuffer: Float32Array[] = [];

  consume(chroma: Float32Array): ScaleCandidate[] {
    // Accumulate frames
    this.frameBuffer.push(chroma.slice() as Float32Array);
    if (this.frameBuffer.length > BUFFER_SIZE) {
      this.frameBuffer.shift();
    }

    if (this.frameBuffer.length < 4) return [];

    // Weighted accumulation + normalize
    const accumulated = weightedChromaSum(this.frameBuffer, DECAY);
    const normalized = normalize(accumulated);

    // Extract active pitch classes
    const activePCs: string[] = [];
    for (let i = 0; i < 12; i++) {
      if (normalized[i] >= THRESHOLD) {
        activePCs.push(chromaIndexToName(i));
      }
    }

    if (activePCs.length === 0) return [];

    // Match against scales via Tonal.js
    const candidates = Scale.detect(activePCs);
    if (candidates.length === 0) return [];

    // Score each candidate
    const scored = candidates
      .slice(0, 5)
      .map((name) => ({ name, score: scoreCandidate(name, normalized) }))
      .sort((a, b) => b.score - a.score);

    const top = scored[0];
    const second = scored[1];
    const confidence = scaleConfidence(top.score, second?.score ?? 0);

    return scored.slice(0, 3).map((c, i) => ({
      name: c.name,
      score: c.score,
      confidence: i === 0 ? confidence : 0,
    }));
  }

  reset(): void {
    this.frameBuffer = [];
  }
}

function scoreCandidate(scaleName: string, chroma: Float32Array): number {
  const scale = Scale.get(scaleName);
  if (!scale.notes || scale.notes.length === 0) return 0;

  const scaleIndices = scale.notes
    .map((n) => Note.chroma(n))
    .filter((i): i is number => i !== null);

  // Sum energy at scale note positions (coverage)
  const coverage = scaleIndices.reduce((sum, i) => sum + (chroma[i] ?? 0), 0);

  // Sum energy at non-scale positions (penalty)
  const outside = Array.from(chroma).reduce(
    (sum, v, i) => (scaleIndices.includes(i) ? sum : sum + v),
    0
  );

  return coverage - 0.5 * outside;
}
