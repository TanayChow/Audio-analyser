import Meyda from 'meyda';
import type { AudioAnalyzer, AudioFrame } from './AudioAnalyzer';

export class MeydaAnalyzer implements AudioAnalyzer {
  readonly name = 'Meyda';
  private sampleRate = 44100;
  private bufferSize = 4096;

  async initialize(sampleRate: number, bufferSize: number): Promise<void> {
    this.sampleRate = sampleRate;
    this.bufferSize = bufferSize;
    // Meyda is synchronous — no async setup needed
  }

  process(buffer: Float32Array): Promise<AudioFrame> {
    const features = Meyda.extract(
      ['chroma', 'rms', 'energy', 'spectralCentroid'],
      buffer
    ) as {
      chroma: number[];
      rms: number;
      energy: number;
      spectralCentroid: number;
    } | null;

    if (!features) {
      return Promise.resolve({
        timestamp: performance.now(),
        chroma: new Float32Array(12),
        rms: 0,
        energy: 0,
        spectralCentroid: 0,
      });
    }

    return Promise.resolve({
      timestamp: performance.now(),
      chroma: new Float32Array(features.chroma ?? new Array(12).fill(0)),
      rms: features.rms ?? 0,
      energy: features.energy ?? 0,
      spectralCentroid: features.spectralCentroid ?? 0,
    });
  }

  dispose(): void {
    // Nothing to clean up for Meyda
  }
}
