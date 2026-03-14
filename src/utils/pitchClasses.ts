// Chroma index 0 = C, 1 = C#, 2 = D, ..., 11 = B
export const PITCH_CLASS_NAMES = [
  'C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B',
] as const;

export function chromaIndexToName(index: number): string {
  return PITCH_CLASS_NAMES[((index % 12) + 12) % 12];
}
