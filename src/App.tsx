import { ExperimentContextProvider } from './context/ExperimentContext';
import { WaveformMeter } from './components/WaveformMeter';
import { ChromagramVisualizer } from './components/ChromagramVisualizer';
import { ScaleDisplay } from './components/ScaleDisplay';
import { BpmDisplay } from './components/BpmDisplay';
import { AnalyzerToggle } from './components/experiment/AnalyzerToggle';
import { ComparisonPanel } from './components/experiment/ComparisonPanel';
import { useAudioEngine } from './hooks/useAudioEngine';
import { useAnalysisStore } from './store/analysisStore';

function AudioApp() {
  const { isRunning, start, stop, error } = useAudioEngine();
  const chromagram = useAnalysisStore((s) => s.chromagram);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0a0a0a',
        color: '#fff',
        fontFamily: 'system-ui, sans-serif',
        padding: '24px 16px',
        maxWidth: 480,
        margin: '0 auto',
      }}
    >
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ margin: 0, fontSize: 20, fontWeight: 700 }}>Audio Analyzer</h1>
        <p style={{ margin: '4px 0 0', fontSize: 13, color: '#666' }}>
          Scale &amp; BPM detection from microphone
        </p>
      </div>

      {!isRunning ? (
        <button
          onClick={() => void start()}
          style={{
            width: '100%',
            padding: '14px',
            background: '#3366ff',
            color: '#fff',
            border: 'none',
            borderRadius: 10,
            fontSize: 16,
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: 24,
          }}
        >
          Start Listening
        </button>
      ) : (
        <button
          onClick={stop}
          style={{
            width: '100%',
            padding: '14px',
            background: '#333',
            color: '#ccc',
            border: 'none',
            borderRadius: 10,
            fontSize: 16,
            fontWeight: 600,
            cursor: 'pointer',
            marginBottom: 24,
          }}
        >
          Stop
        </button>
      )}

      {error && (
        <div
          style={{
            background: 'rgba(255,68,68,0.1)',
            border: '1px solid #ff4444',
            borderRadius: 8,
            padding: '10px 14px',
            color: '#ff8888',
            fontSize: 13,
            marginBottom: 16,
          }}
        >
          {error}
        </div>
      )}

      {isRunning && (
        <>
          <AnalyzerToggle />
          <WaveformMeter />
          <ChromagramVisualizer chroma={chromagram} label="Chromagram" />
          <ScaleDisplay />
          <BpmDisplay />
          <ComparisonPanel />
        </>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ExperimentContextProvider>
      <AudioApp />
    </ExperimentContextProvider>
  );
}
