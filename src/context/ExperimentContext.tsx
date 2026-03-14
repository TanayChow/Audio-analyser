import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { AnalyzerType, ComparisonFrame } from '../audio/analyzers/AudioAnalyzer';
import type { AudioEngine } from '../audio/AudioEngine';

interface ExperimentState {
  analyzerType: AnalyzerType;
  comparisonMode: boolean;
  isInitializing: boolean;
  comparisonFrame: ComparisonFrame | null;
  engineRef: React.MutableRefObject<AudioEngine | null>;
  setAnalyzerType: (type: AnalyzerType) => void;
  toggleComparisonMode: () => void;
}

const ExperimentContext = createContext<ExperimentState | null>(null);

export function ExperimentContextProvider({ children }: { children: ReactNode }) {
  const engineRef = useRef<AudioEngine | null>(null);
  const [analyzerType, setAnalyzerTypeState] = useState<AnalyzerType>('meyda');
  const [comparisonMode, setComparisonMode] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [comparisonFrame, setComparisonFrame] = useState<ComparisonFrame | null>(null);

  const setAnalyzerType = useCallback(async (type: AnalyzerType) => {
    const engine = engineRef.current;
    if (!engine) {
      setAnalyzerTypeState(type);
      setComparisonMode(false);
      return;
    }

    setIsInitializing(true);
    try {
      if (comparisonMode) {
        // Exit comparison mode, switch to selected single analyzer
        engine.disableComparison(type);
        setComparisonMode(false);
      } else {
        await engine.switchAnalyzer(type);
      }
      setAnalyzerTypeState(type);
    } finally {
      setIsInitializing(false);
    }
  }, [comparisonMode]);

  const toggleComparisonMode = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;

    if (comparisonMode) {
      // Exit comparison — keep current analyzerType
      engine.disableComparison(analyzerType);
      setComparisonMode(false);
      setComparisonFrame(null);
      return;
    }

    setIsInitializing(true);
    try {
      await engine.enableComparison((frame) => {
        setComparisonFrame(frame);
      });
      setComparisonMode(true);
    } finally {
      setIsInitializing(false);
    }
  }, [comparisonMode, analyzerType]);

  return (
    <ExperimentContext.Provider
      value={{
        analyzerType,
        comparisonMode,
        isInitializing,
        comparisonFrame,
        engineRef,
        setAnalyzerType,
        toggleComparisonMode,
      }}
    >
      {children}
    </ExperimentContext.Provider>
  );
}

export function useExperiment(): ExperimentState {
  const ctx = useContext(ExperimentContext);
  if (!ctx) throw new Error('useExperiment must be used within ExperimentContextProvider');
  return ctx;
}
