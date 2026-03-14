// EssentiaWorker — runs inside a Web Worker
// Handles WASM initialization and per-buffer audio analysis
// Uses ESM-specific dist files to avoid the CJS `require` error in workers

interface WorkerMessage {
  type: 'INIT' | 'PROCESS';
  id?: number;
  sampleRate?: number;
  bufferSize?: number;
  buffer?: Float32Array;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let essentia: any = null;

self.addEventListener('message', async (event: MessageEvent<WorkerMessage>) => {
  const { type } = event.data;

  if (type === 'INIT') {
    try {
      // Import ESM builds directly — the package root is CJS and uses require()
      // EssentiaWASM is a named export of the already-initialized Emscripten module,
      // not a factory function — pass it directly to the Essentia constructor
      const [{ EssentiaWASM }, { default: Essentia }] = await Promise.all([
        import(/* @vite-ignore */ 'essentia.js/dist/essentia-wasm.es.js'),
        import(/* @vite-ignore */ 'essentia.js/dist/essentia.js-core.es.js'),
      ]);

      essentia = new Essentia(EssentiaWASM);

      self.postMessage({ type: 'READY' });
    } catch (err) {
      self.postMessage({ type: 'ERROR', message: String(err) });
    }
    return;
  }

  if (type === 'PROCESS' && essentia && event.data.buffer) {
    const { id, buffer } = event.data;
    try {
      const vector = essentia.arrayToVector(buffer);

      // Compute spectrum once for reuse
      const spectrum = essentia.Spectrum(vector).spectrum;
      const peaks = essentia.SpectralPeaks(spectrum);

      // HPCP (Harmonic Pitch Class Profile) — higher quality than raw chroma
      const hpcpResult = essentia.HPCP(peaks.frequencies, peaks.magnitudes);
      const chroArray: number[] = Array.from({ length: 12 }, (_, i) =>
        hpcpResult.hpcp.get(i) as number
      );

      const rmsResult = essentia.RMS(vector);
      const energyResult = essentia.Energy(vector);
      const centroidResult = essentia.Centroid(spectrum);

      self.postMessage({
        type: 'FRAME',
        id,
        frame: {
          timestamp: performance.now(),
          chroma: chroArray,
          rms: rmsResult.rms,
          energy: energyResult.energy,
          spectralCentroid: centroidResult.centroid,
        },
      });
    } catch {
      // On error send a zero frame so the pipeline doesn't stall
      self.postMessage({
        type: 'FRAME',
        id,
        frame: {
          timestamp: performance.now(),
          chroma: new Array(12).fill(0),
          rms: 0,
          energy: 0,
          spectralCentroid: 0,
        },
      });
    }
    return;
  }
});
