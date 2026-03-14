import type { AudioAnalyzer, AnalyzerType } from './AudioAnalyzer';

export async function createAnalyzer(
  type: AnalyzerType,
  sampleRate: number,
  bufferSize: number
): Promise<AudioAnalyzer> {
  if (type === 'meyda') {
    const { MeydaAnalyzer } = await import('./MeydaAnalyzer');
    const analyzer = new MeydaAnalyzer();
    await analyzer.initialize(sampleRate, bufferSize);
    return analyzer;
  }

  // Essentia — lazy loaded, WASM only fetched when this branch runs
  const { EssentiaAnalyzer } = await import('./EssentiaAnalyzer');
  const analyzer = new EssentiaAnalyzer();
  await analyzer.initialize(sampleRate, bufferSize);
  return analyzer;
}
