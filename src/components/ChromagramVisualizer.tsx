import { PITCH_CLASS_NAMES } from '../utils/pitchClasses';

interface Props {
  chroma: Float32Array;
  label?: string;
}

export function ChromagramVisualizer({ chroma, label }: Props) {
  const max = Math.max(...chroma, 0.001);

  return (
    <div style={{ marginBottom: 16 }}>
      {label && (
        <div style={{ fontSize: 12, color: '#888', marginBottom: 4 }}>{label}</div>
      )}
      <div style={{ display: 'flex', gap: 3, alignItems: 'flex-end', height: 60 }}>
        {PITCH_CLASS_NAMES.map((name, i) => {
          const height = Math.round((chroma[i] / max) * 100);
          const isSharp = name.includes('#');
          return (
            <div
              key={name}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                flex: 1,
              }}
            >
              <div
                style={{
                  width: '100%',
                  height: `${height}%`,
                  minHeight: 2,
                  background: isSharp ? '#6688ff' : '#44aaff',
                  borderRadius: '2px 2px 0 0',
                  transition: 'height 80ms linear',
                }}
              />
              <div
                style={{
                  fontSize: 9,
                  color: '#666',
                  marginTop: 2,
                  whiteSpace: 'nowrap',
                }}
              >
                {name}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
