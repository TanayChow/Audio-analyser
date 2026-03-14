import { useExperiment } from '../../context/ExperimentContext';
import type { AnalyzerType } from '../../audio/analyzers/AudioAnalyzer';

const OPTIONS: Array<{ label: string; value: AnalyzerType | 'compare' }> = [
  { label: 'Meyda', value: 'meyda' },
  { label: 'Essentia', value: 'essentia' },
  { label: 'Compare', value: 'compare' },
];

export function AnalyzerToggle() {
  const { analyzerType, comparisonMode, isInitializing, setAnalyzerType, toggleComparisonMode } =
    useExperiment();

  const activeValue = comparisonMode ? 'compare' : analyzerType;

  const handleClick = (value: AnalyzerType | 'compare') => {
    if (isInitializing) return;
    if (value === 'compare') {
      void toggleComparisonMode();
    } else {
      void setAnalyzerType(value);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        gap: 2,
        background: '#1a1a1a',
        borderRadius: 8,
        padding: 3,
        marginBottom: 24,
      }}
    >
      {OPTIONS.map(({ label, value }) => {
        const isActive = activeValue === value;
        return (
          <button
            key={value}
            onClick={() => handleClick(value)}
            disabled={isInitializing}
            style={{
              flex: 1,
              padding: '6px 12px',
              borderRadius: 6,
              border: 'none',
              cursor: isInitializing ? 'wait' : 'pointer',
              background: isActive ? '#3366ff' : 'transparent',
              color: isActive ? '#fff' : '#888',
              fontSize: 13,
              fontWeight: isActive ? 600 : 400,
              transition: 'all 150ms',
            }}
          >
            {isInitializing && isActive ? '...' : label}
          </button>
        );
      })}
    </div>
  );
}
