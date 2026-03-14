import { useAnalysisStore } from '../store/analysisStore';

export function WaveformMeter() {
  const rms = useAnalysisStore((s) => s.rms);
  const level = Math.min(1, rms * 4); // scale up for visibility

  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>Input Level</div>
      <div
        style={{
          height: 12,
          background: '#222',
          borderRadius: 6,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${level * 100}%`,
            height: '100%',
            background: level > 0.8 ? '#ff4444' : level > 0.5 ? '#ffaa00' : '#44cc88',
            transition: 'width 80ms linear',
          }}
        />
      </div>
    </div>
  );
}
