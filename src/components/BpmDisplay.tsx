import { useAnalysisStore } from '../store/analysisStore';
import { ConfidenceIndicator } from './ConfidenceIndicator';

export function BpmDisplay() {
  const currentBpm = useAnalysisStore((s) => s.currentBpm);
  const rms = useAnalysisStore((s) => s.rms);

  const isListening = rms < 0.005;

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>BPM</div>
      {isListening || currentBpm.bpm === 0 ? (
        <div style={{ fontSize: 28, color: '#555', fontStyle: 'italic' }}>
          Listening...
        </div>
      ) : (
        <>
          <div style={{ fontSize: 48, fontWeight: 700, marginBottom: 8 }}>
            {currentBpm.bpm}
          </div>
          <ConfidenceIndicator value={currentBpm.confidence} />
        </>
      )}
    </div>
  );
}
