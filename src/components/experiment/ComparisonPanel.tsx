import { memo } from 'react';
import { useExperiment } from '../../context/ExperimentContext';
import { ChromagramVisualizer } from '../ChromagramVisualizer';
import type { AudioFrame } from '../../audio/analyzers/AudioAnalyzer';

function AnalyzerColumn({
  label,
  frame,
  otherFrame,
}: {
  label: string;
  frame: AudioFrame;
  otherFrame: AudioFrame;
}) {
  const bpmDelta = Math.abs(frame.rms - otherFrame.rms) > 0.05;

  return (
    <div
      style={{
        flex: 1,
        background: '#111',
        borderRadius: 8,
        padding: 16,
      }}
    >
      <div
        style={{
          fontSize: 13,
          fontWeight: 600,
          marginBottom: 12,
          color: '#aaa',
          textTransform: 'uppercase',
          letterSpacing: 1,
        }}
      >
        {label}
      </div>

      <ChromagramVisualizer chroma={frame.chroma} />

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 12 }}>
        <MetricRow
          label="RMS"
          value={frame.rms.toFixed(4)}
          highlight={bpmDelta}
        />
        <MetricRow
          label="Energy"
          value={frame.energy.toFixed(4)}
          highlight={Math.abs(frame.energy - otherFrame.energy) > 0.1}
        />
        <MetricRow
          label="Spectral Centroid"
          value={`${Math.round(frame.spectralCentroid)} Hz`}
          highlight={Math.abs(frame.spectralCentroid - otherFrame.spectralCentroid) > 200}
        />
      </div>
    </div>
  );
}

function MetricRow({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight: boolean;
}) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        fontSize: 12,
        padding: '4px 6px',
        borderRadius: 4,
        background: highlight ? 'rgba(255,170,0,0.1)' : 'transparent',
      }}
    >
      <span style={{ color: '#666' }}>{label}</span>
      <span style={{ color: highlight ? '#ffaa00' : '#ccc' }}>{value}</span>
    </div>
  );
}

export const ComparisonPanel = memo(function ComparisonPanel() {
  const { comparisonFrame, comparisonMode } = useExperiment();

  if (!comparisonMode || !comparisonFrame) {
    return null;
  }

  return (
    <div>
      <div
        style={{
          fontSize: 12,
          color: '#888',
          marginBottom: 8,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <span
          style={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            background: '#44cc88',
            display: 'inline-block',
          }}
        />
        Live comparison — highlighted cells diverge
      </div>
      <div style={{ display: 'flex', gap: 12 }}>
        <AnalyzerColumn
          label="Meyda"
          frame={comparisonFrame.primary}
          otherFrame={comparisonFrame.secondary}
        />
        <AnalyzerColumn
          label="Essentia"
          frame={comparisonFrame.secondary}
          otherFrame={comparisonFrame.primary}
        />
      </div>
    </div>
  );
});
