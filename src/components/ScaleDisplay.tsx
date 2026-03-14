import { useAnalysisStore } from '../store/analysisStore';
import { ConfidenceIndicator } from './ConfidenceIndicator';

export function ScaleDisplay() {
  const currentScale = useAnalysisStore((s) => s.currentScale);
  const rms = useAnalysisStore((s) => s.rms);

  const isListening = rms < 0.005;
  const top = currentScale[0];

  return (
    <div style={{ marginBottom: 24 }}>
      <div style={{ fontSize: 12, color: '#888', marginBottom: 8 }}>Detected Scale</div>
      {isListening || !top ? (
        <div style={{ fontSize: 28, color: '#555', fontStyle: 'italic' }}>
          Listening...
        </div>
      ) : (
        <>
          <div style={{ fontSize: 32, fontWeight: 700, marginBottom: 8 }}>
            {top.name}
          </div>
          <ConfidenceIndicator value={top.confidence} />
          {currentScale.slice(1).map((c) => (
            <div key={c.name} style={{ fontSize: 13, color: '#666', marginTop: 4 }}>
              Also: {c.name}
            </div>
          ))}
        </>
      )}
    </div>
  );
}
