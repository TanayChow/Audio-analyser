import { create } from 'zustand';
import type { ScaleCandidate } from '../audio/ScaleDetector';
import type { BpmResult } from '../audio/BpmDetector';

interface AnalysisState {
  currentScale: ScaleCandidate[];
  currentBpm: BpmResult;
  chromagram: Float32Array;
  rms: number;
  scaleHistory: string[];

  setAnalysis: (
    scale: ScaleCandidate[],
    bpm: BpmResult,
    chroma: Float32Array,
    rms: number
  ) => void;
}

export const useAnalysisStore = create<AnalysisState>((set) => ({
  currentScale: [],
  currentBpm: { bpm: 0, confidence: 0 },
  chromagram: new Float32Array(12),
  rms: 0,
  scaleHistory: [],

  setAnalysis: (scale, bpm, chroma, rms) =>
    set((state) => {
      const topScale = scale[0]?.name ?? null;
      const scaleHistory = topScale
        ? [...state.scaleHistory.slice(-9), topScale]
        : state.scaleHistory;
      return { currentScale: scale, currentBpm: bpm, chromagram: chroma, rms, scaleHistory };
    }),
}));
