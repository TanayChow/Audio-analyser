import type { AudioAnalyzer, AudioFrame } from './AudioAnalyzer';
import EssentiaWorkerUrl from './essentia/EssentiaWorker?worker';

interface WorkerResponse {
  type: 'READY' | 'FRAME' | 'ERROR';
  id?: number;
  frame?: {
    timestamp: number;
    chroma: number[];
    rms: number;
    energy: number;
    spectralCentroid: number;
  };
  message?: string;
}

export class EssentiaAnalyzer implements AudioAnalyzer {
  readonly name = 'Essentia';
  private worker: Worker | null = null;
  private pendingFrames = new Map<number, (frame: AudioFrame) => void>();
  private frameCounter = 0;

  async initialize(_sampleRate: number, _bufferSize: number): Promise<void> {
    return new Promise((resolve, reject) => {
      this.worker = new EssentiaWorkerUrl();

      this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
        const { type } = event.data;

        if (type === 'READY') {
          resolve();
          return;
        }

        if (type === 'ERROR') {
          reject(new Error(event.data.message ?? 'Essentia worker error'));
          return;
        }

        if (type === 'FRAME' && event.data.id !== undefined && event.data.frame) {
          const pending = this.pendingFrames.get(event.data.id);
          if (pending) {
            const raw = event.data.frame;
            pending({
              timestamp: raw.timestamp,
              chroma: new Float32Array(raw.chroma),
              rms: raw.rms,
              energy: raw.energy,
              spectralCentroid: raw.spectralCentroid,
            });
            this.pendingFrames.delete(event.data.id);
          }
        }
      };

      this.worker.onerror = (err) => {
        reject(new Error(`Worker error: ${err.message}`));
      };

      this.worker.postMessage({ type: 'INIT' });
    });
  }

  process(buffer: Float32Array): Promise<AudioFrame> {
    if (!this.worker) {
      return Promise.resolve({
        timestamp: performance.now(),
        chroma: new Float32Array(12),
        rms: 0,
        energy: 0,
        spectralCentroid: 0,
      });
    }

    const id = this.frameCounter++;
    return new Promise((resolve) => {
      this.pendingFrames.set(id, resolve);
      // Use a copy since we can't transfer and keep the original
      this.worker!.postMessage({ type: 'PROCESS', id, buffer: buffer.slice() });
    });
  }

  dispose(): void {
    this.worker?.terminate();
    this.worker = null;
    this.pendingFrames.clear();
  }
}
