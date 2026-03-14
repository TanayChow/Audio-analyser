import { useCallback, useState } from 'react';
import { AudioEngine } from '../audio/AudioEngine';
import { useAnalysisStore } from '../store/analysisStore';
import { useAnimationFrame } from './useAnimationFrame';
import { useExperiment } from '../context/ExperimentContext';

export function useAudioEngine() {
  const engineRef = useExperiment().engineRef;
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const setAnalysis = useAnalysisStore((s) => s.setAnalysis);

  // Poll audio results at 60fps — active state drives the RAF loop reactively
  useAnimationFrame(() => {
    const engine = engineRef.current;
    if (!engine?.isRunning) return;
    const result = engine.getLatestResult();
    setAnalysis(result.scale, result.bpm, result.chroma, result.rms);
  }, isRunning);

  const start = useCallback(async () => {
    try {
      const engine = new AudioEngine();
      engineRef.current = engine;
      await engine.start('meyda');
      setIsRunning(true);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Microphone access denied');
    }
  }, [engineRef]);

  const stop = useCallback(() => {
    engineRef.current?.dispose();
    engineRef.current = null;
    setIsRunning(false);
  }, [engineRef]);

  return { isRunning, start, stop, error };
}
