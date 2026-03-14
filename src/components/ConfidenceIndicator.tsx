interface Props {
  value: number; // 0–100
}

export function ConfidenceIndicator({ value }: Props) {
  const color = value > 70 ? '#44cc88' : value > 40 ? '#ffaa00' : '#ff6644';
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <div
        style={{
          flex: 1,
          height: 4,
          background: '#222',
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            width: `${value}%`,
            height: '100%',
            background: color,
            transition: 'width 200ms ease',
          }}
        />
      </div>
      <span style={{ fontSize: 11, color, minWidth: 32, textAlign: 'right' }}>
        {value}%
      </span>
    </div>
  );
}
