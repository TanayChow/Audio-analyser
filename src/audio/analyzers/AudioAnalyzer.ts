export interface AudioFrame {
  timestamp: number;
  chroma: Float32Array; // 12 elements, C through B
  rms: number;
  energy: number;
  spectralCentroid: number;
}

export interface ComparisonFrame {
  timestamp: number;
  primary: AudioFrame;   // Meyda
  secondary: AudioFrame; // Essentia
}

export interface AudioAnalyzer {
  readonly name: string;
  initialize(sampleRate: number, bufferSize: number): Promise<void>;
  process(buffer: Float32Array): Promise<AudioFrame>;
  dispose(): void;
}

export type AnalyzerType = 'meyda' | 'essentia';
