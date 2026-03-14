import { ema } from '../utils/smoothing';
import { bpmConfidence } from '../utils/confidence';

const FLUX_WINDOW = 40;      // frames for dynamic threshold
const ONSET_BUFFER = 32;     // max onset timestamps to keep
const BPM_BIN_WIDTH = 4;     // BPM histogram bin size
const MIN_BPM = 40;
const MAX_BPM = 240;
const STABILITY_THRESHOLD = 0.10;  // 10% change before updating displayed BPM

export interface BpmResult {
  bpm: number;
  confidence: number;
}

export class BpmDetector {
  private previousEnergy = 0;
  private fluxHistory: number[] = [];
  private onsetTimestamps: number[] = [];
  private displayedBpm = 0;
  private lastUpdateTime = 0;

  consume(energy: number, timestamp: number): BpmResult {
    // Energy flux (half-wave rectified)
    const flux = Math.max(0, energy - this.previousEnergy);
    this.previousEnergy = energy;

    this.fluxHistory.push(flux);
    if (this.fluxHistory.length > FLUX_WINDOW) {
      this.fluxHistory.shift();
    }

    // Dynamic threshold = mean of recent flux values * sensitivity
    const meanFlux =
      this.fluxHistory.reduce((s, v) => s + v, 0) / this.fluxHistory.length;
    const dynamicThreshold = meanFlux * 1.5;

    if (flux > dynamicThreshold && flux > 0.001) {
      this.onsetTimestamps.push(timestamp);
      if (this.onsetTimestamps.length > ONSET_BUFFER) {
        this.onsetTimestamps.shift();
      }
    }

    if (this.onsetTimestamps.length < 8) {
      return { bpm: 0, confidence: 0 };
    }

    return this.calculateBpm(timestamp);
  }

  private calculateBpm(now: number): BpmResult {
    const onsets = this.onsetTimestamps;

    // Compute consecutive inter-onset intervals (ms)
    const iois: number[] = [];
    for (let i = 1; i < onsets.length; i++) {
      iois.push(onsets[i] - onsets[i - 1]);
    }

    // Generate BPM candidates (including half-time and double-time)
    const candidates = iois.flatMap((ioi) => {
      const base = 60000 / ioi;
      return [base, base * 2, base / 2];
    }).filter((bpm) => bpm >= MIN_BPM && bpm <= MAX_BPM);

    if (candidates.length === 0) return { bpm: this.displayedBpm, confidence: 0 };

    // Histogram
    const bins: Map<number, number> = new Map();
    for (const bpm of candidates) {
      const bin = Math.round(bpm / BPM_BIN_WIDTH) * BPM_BIN_WIDTH;
      bins.set(bin, (bins.get(bin) ?? 0) + 1);
    }

    let peakBin = 0;
    let peakCount = 0;
    for (const [bin, count] of bins) {
      if (count > peakCount) {
        peakCount = count;
        peakBin = bin;
      }
    }

    const confidence = bpmConfidence(peakCount, candidates.length);
    const rawBpm = peakBin;

    // Stability filter: only update if significant change or stale for 3s
    const isStale = now - this.lastUpdateTime > 3000;
    const isSignificant =
      this.displayedBpm === 0 ||
      Math.abs(rawBpm - this.displayedBpm) / this.displayedBpm > STABILITY_THRESHOLD;

    if (isStale || isSignificant) {
      this.displayedBpm = this.displayedBpm === 0
        ? rawBpm
        : Math.round(ema(this.displayedBpm, rawBpm, 0.3));
      this.lastUpdateTime = now;
    }

    return { bpm: this.displayedBpm, confidence };
  }

  reset(): void {
    this.previousEnergy = 0;
    this.fluxHistory = [];
    this.onsetTimestamps = [];
    this.displayedBpm = 0;
    this.lastUpdateTime = 0;
  }
}
