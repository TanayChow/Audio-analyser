import type { AudioAnalyzer, AudioFrame, ComparisonFrame } from './AudioAnalyzer';

export class ComparisonAnalyzer {
  constructor(
    private primary: AudioAnalyzer,
    private secondary: AudioAnalyzer,
    private onComparison: (frame: ComparisonFrame) => void
  ) {}

  async process(buffer: Float32Array): Promise<AudioFrame> {
    const [a, b] = await Promise.all([
      this.primary.process(buffer.slice()),
      this.secondary.process(buffer.slice()),
    ]);

    this.onComparison({
      timestamp: a.timestamp,
      primary: a,
      secondary: b,
    });

    // Downstream detectors receive only primary (Meyda) frame
    return a;
  }

  dispose(): void {
    this.primary.dispose();
    this.secondary.dispose();
  }
}
