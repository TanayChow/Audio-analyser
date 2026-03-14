import { MicrophoneCapture } from './MicrophoneCapture';
import { FeatureExtractor, type AnalysisResult } from './FeatureExtractor';
import type { ComparisonFrame, AnalyzerType } from './analyzers/AudioAnalyzer';

export class AudioEngine {
  private context: AudioContext | null = null;
  private capture = new MicrophoneCapture();
  readonly featureExtractor = new FeatureExtractor();
  private running = false;

  async start(initialType: AnalyzerType = 'meyda'): Promise<void> {
    if (this.running) return;

    // AudioContext must be created after a user gesture
    this.context = new AudioContext();
    if (this.context.state === 'suspended') {
      await this.context.resume();
    }

    const stream = await this.capture.start();
    const source = this.context.createMediaStreamSource(stream);

    await this.featureExtractor.initialize(this.context, source, initialType);
    this.running = true;
  }

  getLatestResult(): AnalysisResult {
    return this.featureExtractor.getLatestResult();
  }

  async switchAnalyzer(type: AnalyzerType): Promise<void> {
    return this.featureExtractor.switchAnalyzer(type);
  }

  async enableComparison(onFrame: (frame: ComparisonFrame) => void): Promise<void> {
    return this.featureExtractor.enableComparison(onFrame);
  }

  disableComparison(keepType: AnalyzerType = 'meyda'): void {
    this.featureExtractor.disableComparison(keepType);
  }

  get isRunning(): boolean {
    return this.running;
  }

  dispose(): void {
    this.featureExtractor.dispose();
    this.capture.stop();
    this.context?.close();
    this.context = null;
    this.running = false;
  }
}
