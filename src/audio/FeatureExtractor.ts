import type { AudioFrame, ComparisonFrame, AnalyzerType } from './analyzers/AudioAnalyzer';
import type { AudioAnalyzer } from './analyzers/AudioAnalyzer';
import { ComparisonAnalyzer } from './analyzers/ComparisonAnalyzer';
import { createAnalyzer } from './analyzers/AnalyzerFactory';
import { ScaleDetector, type ScaleCandidate } from './ScaleDetector';
import { BpmDetector, type BpmResult } from './BpmDetector';

const BUFFER_SIZE = 4096;

export interface AnalysisResult {
  scale: ScaleCandidate[];
  bpm: BpmResult;
  chroma: Float32Array;
  rms: number;
}

export class FeatureExtractor {
  private activeAnalyzer: AudioAnalyzer | ComparisonAnalyzer | null = null;
  private comparisonAnalyzer: ComparisonAnalyzer | null = null;
  private scaleDetector = new ScaleDetector();
  private bpmDetector = new BpmDetector();
  private scriptProcessor: ScriptProcessorNode | null = null;
  private latestResult: AnalysisResult = {
    scale: [],
    bpm: { bpm: 0, confidence: 0 },
    chroma: new Float32Array(12),
    rms: 0,
  };
  private switching = false;
  private comparisonCallback: ((frame: ComparisonFrame) => void) | null = null;
  private sampleRate = 44100;

  async initialize(
    context: AudioContext,
    source: AudioNode,
    initialType: AnalyzerType = 'meyda'
  ): Promise<void> {
    this.sampleRate = context.sampleRate;
    this.activeAnalyzer = await createAnalyzer(initialType, this.sampleRate, BUFFER_SIZE);

    // Use ScriptProcessorNode (deprecated but universally supported)
    this.scriptProcessor = context.createScriptProcessor(BUFFER_SIZE, 1, 1);
    this.scriptProcessor.onaudioprocess = this.onAudioProcess;
    source.connect(this.scriptProcessor);
    this.scriptProcessor.connect(context.destination);
  }

  private onAudioProcess = async (event: AudioProcessingEvent): Promise<void> => {
    if (this.switching || !this.activeAnalyzer) return;

    const buffer = event.inputBuffer.getChannelData(0);
    const copy = buffer.slice() as Float32Array;

    try {
      const frame: AudioFrame = await this.activeAnalyzer.process(copy);
      this.updateResult(frame);
    } catch {
      // Ignore processing errors during transitions
    }
  };

  private updateResult(frame: AudioFrame): void {
    const scale = this.scaleDetector.consume(frame.chroma);
    const bpm = this.bpmDetector.consume(frame.energy, frame.timestamp);

    this.latestResult = {
      scale,
      bpm,
      chroma: frame.chroma,
      rms: frame.rms,
    };
  }

  getLatestResult(): AnalysisResult {
    return this.latestResult;
  }

  async switchAnalyzer(type: AnalyzerType): Promise<void> {
    this.switching = true;
    try {
      const old = this.activeAnalyzer;
      this.comparisonAnalyzer = null;
      this.comparisonCallback = null;

      const next = await createAnalyzer(type, this.sampleRate, BUFFER_SIZE);
      this.activeAnalyzer = next;
      old?.dispose();
    } finally {
      this.switching = false;
    }
  }

  async enableComparison(onFrame: (frame: ComparisonFrame) => void): Promise<void> {
    this.switching = true;
    try {
      const old = this.activeAnalyzer;

      const [primary, secondary] = await Promise.all([
        createAnalyzer('meyda', this.sampleRate, BUFFER_SIZE),
        createAnalyzer('essentia', this.sampleRate, BUFFER_SIZE),
      ]);

      const comparison = new ComparisonAnalyzer(primary, secondary, onFrame);
      this.comparisonAnalyzer = comparison;
      this.comparisonCallback = onFrame;
      this.activeAnalyzer = comparison as unknown as AudioAnalyzer;
      old?.dispose();
    } finally {
      this.switching = false;
    }
  }

  disableComparison(keepType: AnalyzerType = 'meyda'): void {
    // Will be replaced by switchAnalyzer
    void this.switchAnalyzer(keepType);
    this.comparisonAnalyzer = null;
    this.comparisonCallback = null;
  }

  dispose(): void {
    this.switching = true;
    this.scriptProcessor?.disconnect();
    this.scriptProcessor = null;
    this.activeAnalyzer?.dispose();
    this.activeAnalyzer = null;
    this.scaleDetector.reset();
    this.bpmDetector.reset();
  }
}
