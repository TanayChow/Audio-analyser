# Audio Analyzer — Project & Architecture

## What It Does

A real-time web app that listens via the device microphone (laptop or phone) and extracts musical metadata from live audio:

- **Musical scale** — e.g. "C Major", "A Minor", "D Dorian" with confidence score
- **BPM** — beats per minute, detected from rhythmic energy onsets
- **Chromagram** — live 12-bar pitch class visualisation (C through B)
- **Input level meter** — confirms microphone is capturing signal

Think of it as Shazam for musical structure rather than song identification. The architecture is designed to be extended to chord detection, mood analysis, danceability, and artist fingerprinting in later phases.

---

## Tech Stack

| Layer | Library | Notes |
|---|---|---|
| Framework | React 18 + TypeScript + Vite | Fast HMR, typed DSP code |
| Audio capture | Web Audio API (native) | `getUserMedia` — no library needed |
| Feature extraction | **Meyda.js** (default) | Chromagram, RMS, energy, spectral centroid |
| Feature extraction | **essentia.js** (optional) | HPCP, RhythmExtractor, ChordsDetector, mood ML |
| Music theory | Tonal.js | `Scale.detect()` for pitch-class-to-scale matching |
| State | Zustand | Minimal store for analysis results |
| Build | Vite + HTTPS | Self-signed cert required for `getUserMedia` on LAN |

### Why two feature extraction libraries?

Meyda.js is fast to set up (~50 KB, no WASM) and works well for real-time scale and BPM detection. essentia.js is a professional-grade library from the Music Technology Group (~1 MB WASM) that unlocks a much richer metadata roadmap:

| essentia.js Feature | Use Case |
|---|---|
| `HPCP` | Higher-quality chromagram for polyphonic audio |
| `RhythmExtractor2013` | BPM + individual beat timestamps |
| `ChordsDetector` | Chord sequence (e.g. Am → F → C → G) |
| `KeyExtractor` | Built-in key + scale with confidence |
| `VoiceActivityDetection` | Detect when vocals are present |
| `DanceabilityExtractor` | Quantified rhythmic groove score |
| `MoodAggressive/Happy/Relaxed/Sad` | ML-based mood classification |
| `TuningFrequency` | Concert pitch (440 Hz vs 432 Hz) |
| `MusicExtractor` | All-in-one descriptor for artist/song pipeline |

---

## Project Structure

```
src/
├── App.tsx                        # Root — wraps ExperimentContextProvider
│
├── audio/
│   ├── AudioEngine.ts             # Owns AudioContext, wires the graph
│   ├── MicrophoneCapture.ts       # getUserMedia (echo/noise/AGC all disabled)
│   ├── FeatureExtractor.ts        # Drives the active analyzer, feeds detectors
│   ├── ScaleDetector.ts           # Chromagram accumulation → Tonal.js lookup
│   ├── BpmDetector.ts             # Energy flux onset detection → IOI histogram
│   │
│   └── analyzers/                 # Experimentation layer
│       ├── AudioAnalyzer.ts       # Shared interface + AudioFrame type
│       ├── MeydaAnalyzer.ts       # Meyda wrapper (synchronous, main thread)
│       ├── EssentiaAnalyzer.ts    # Proxy to EssentiaWorker (async, Web Worker)
│       ├── ComparisonAnalyzer.ts  # Runs both in parallel, emits ComparisonFrame
│       ├── AnalyzerFactory.ts     # createAnalyzer() — dynamic imports for code splitting
│       └── essentia/
│           └── EssentiaWorker.ts  # WASM init + per-buffer processing inside worker
│
├── context/
│   └── ExperimentContext.tsx      # analyzerType, comparisonMode, isInitializing state
│
├── hooks/
│   ├── useAudioEngine.ts          # React/audio bridge — RAF polling into Zustand
│   ├── useAnimationFrame.ts       # rAF loop utility
│   └── useMicrophonePermission.ts # Permission state machine
│
├── components/
│   ├── WaveformMeter.tsx          # RMS level bar
│   ├── ChromagramVisualizer.tsx   # 12-bar pitch class display
│   ├── ScaleDisplay.tsx           # Detected scale + confidence
│   ├── BpmDisplay.tsx             # BPM + confidence
│   ├── ConfidenceIndicator.tsx    # Shared confidence bar
│   └── experiment/
│       ├── AnalyzerToggle.tsx     # [Meyda] [Essentia] [Compare] control
│       └── ComparisonPanel.tsx    # Side-by-side live metrics
│
├── store/
│   └── analysisStore.ts           # Zustand: scale, bpm, chromagram, rms
│
└── utils/
    ├── smoothing.ts               # Exponential moving average, weighted chroma sum
    ├── pitchClasses.ts            # Chroma index → note name (C, C#, D…)
    └── confidence.ts              # Confidence scoring formulas
```

---

## Audio Processing Pipeline

```
Microphone (getUserMedia)
    │
    ▼
AudioContext → MediaStreamSourceNode
    │
    ▼
ScriptProcessorNode (4096 samples, ~93ms @ 44.1kHz)
    │  raw Float32Array per frame
    ▼
FeatureExtractor
    │
    ├─ [Meyda mode]      MeydaAnalyzer.process(buffer)
    │                         → AudioFrame { chroma, rms, energy, spectralCentroid }
    │
    ├─ [Essentia mode]   EssentiaAnalyzer.process(buffer)
    │                         → postMessage to EssentiaWorker
    │                         → Worker runs HPCP, RMS, Energy, Centroid
    │                         → resolves AudioFrame via pending Promise map
    │
    └─ [Compare mode]    ComparisonAnalyzer.process(buffer)
              ├── MeydaAnalyzer   → primary AudioFrame
              └── EssentiaAnalyzer → secondary AudioFrame
                        └── onComparison(ComparisonFrame) → ComparisonPanel
    │
    ▼
AudioFrame → ScaleDetector + BpmDetector
    │              (unaware of which library produced the frame)
    ▼
Zustand store → React UI (polled at 60fps via requestAnimationFrame)
```

---

## Scale Detection Algorithm

**File:** `src/audio/ScaleDetector.ts`

1. **Accumulate** — rolling buffer of last 20 frames (~2 seconds), exponentially weighted by age (`0.95^age`)
2. **Threshold** — normalize accumulated chroma to 0–1, mark pitch classes ≥ 0.15 as "active"
3. **Match** — `Scale.detect(activePitchClassNames)` from Tonal.js returns candidate scale names
4. **Score** — for each candidate:
   ```
   score = Σ(chroma[i] for i in scale) − 0.5 × Σ(chroma[i] for i not in scale)
   confidence = (topScore − secondScore) / topScore × 100
   ```
5. Returns top 3 candidates; shows "Listening..." when confidence is near zero

---

## BPM Detection Algorithm

**File:** `src/audio/BpmDetector.ts`

1. **Energy flux** — `flux = max(0, energy − previousEnergy)` (half-wave rectified)
2. **Onset detection** — mark onset when `flux > mean(last 40 fluxes) × 1.5`
3. **IOI histogram** — from last 32 onsets, compute inter-onset intervals; generate BPM candidates including half-time and double-time; bin into histogram (width = 4 BPM)
4. **Stability filter** — only update displayed BPM when ≥8 onsets seen and change exceeds 10%, or value is stale for 3s; apply EMA smoothing

---

## Experimentation System

The app includes a runtime A/B testing system for comparing Meyda.js and essentia.js on the same live audio.

### The Toggle

A three-state segmented control appears in the UI once the microphone is active:

```
[ Meyda ]  [ Essentia ]  [ Compare ]
```

### How Switching Works

**Meyda ↔ Essentia (single analyzer mode)**

1. User clicks [Meyda] or [Essentia]
2. `ExperimentContext.setAnalyzerType(type)` is called
3. `FeatureExtractor.switchAnalyzer(type)` runs:
   - Sets `switching = true` — frames are dropped during transition (no stale data)
   - Disposes current analyzer (terminates Worker if essentia)
   - Calls `AnalyzerFactory.createAnalyzer(type)` — dynamic import triggers code split
     - Meyda: resolves in <10ms
     - Essentia: resolves in ~300–800ms (WASM fetch + compile + Worker init)
   - Swaps in the new analyzer, clears `switching`
4. Toggle shows `...` while `isInitializing = true`; clears when done
5. No page reload — microphone capture continues throughout

**Compare mode**

1. User clicks [Compare]
2. Both `MeydaAnalyzer` and `EssentiaAnalyzer` are created via `AnalyzerFactory`
3. Wrapped in `ComparisonAnalyzer` which calls both via `Promise.all` each frame
4. Primary (Meyda) frame flows to `ScaleDetector` / `BpmDetector` as normal
5. Both frames are emitted as a `ComparisonFrame` → `ExperimentContext` → `ComparisonPanel`
6. Side-by-side panel shows chromagram, RMS, energy, spectral centroid per library
7. Cells where values diverge are highlighted in amber

### Lazy Loading

essentia.js WASM (~1 MB) is **never loaded on initial page load**. The dynamic import in `AnalyzerFactory.ts` causes Vite to code-split the Essentia chunks into separate files that are only fetched when the user explicitly selects Essentia or Compare mode.

To verify: open DevTools → Network tab. `essentia-wasm.es.js` and `essentia.js-core.es.js` should appear in the request list only after clicking [Essentia] or [Compare].

### Experiment State

```typescript
analyzerType: 'meyda' | 'essentia'    // which single analyzer is active
comparisonMode: boolean                // whether both run simultaneously
isInitializing: boolean                // WASM/Worker loading (shows spinner)
comparisonFrame: ComparisonFrame | null // latest side-by-side results
```

### The AudioAnalyzer Interface

All library wrappers implement the same interface, which is why everything above the `analyzers/` directory is unaffected by switching:

```typescript
interface AudioAnalyzer {
  readonly name: string;
  initialize(sampleRate: number, bufferSize: number): Promise<void>;
  process(buffer: Float32Array): Promise<AudioFrame>;
  dispose(): void;
}
```

### Migrating to essentia.js Permanently

When ready to drop Meyda entirely, only 3 files change:

| File | Change |
|---|---|
| `FeatureExtractor.ts` | Default to `'essentia'` in `initialize()` |
| `BpmDetector.ts` | Consume `RhythmExtractor2013` beat timestamps instead of energy flux |
| `ScaleDetector.ts` | Accept HPCP chroma input (already compatible via `AudioFrame`) |

All hooks, components, and the Zustand store remain unchanged.

---

## Development Setup

```bash
npm install
npm run dev       # starts https://localhost:5173 + LAN IP for phone testing
```

HTTPS is required for `getUserMedia` on non-localhost origins. The dev server uses a self-signed certificate via `@vitejs/plugin-basic-ssl` — accept the browser warning on first load.

**Phone testing:** connect the phone to the same WiFi network, then open `https://<your-laptop-LAN-IP>:5173`.

---

## Verification Checklist

| Test | Expected |
|---|---|
| Play 440Hz tone | WaveformMeter reacts; ChromagramVisualizer peaks at index 9 (A) |
| Play individual notes | Chromagram peak matches pitch class |
| Play C major scale | Scale shows "C major" or "A minor" (same pitch classes) |
| Metronome at 120 BPM | BPM display converges to 120 ± 2 within 8–10 beats |
| Silence for 3s | Displays reset to "Listening..." |
| Click [Essentia] | Spinner appears, clears on init; analysis resumes without reload |
| Click [Compare] | ComparisonPanel shows two columns; diverging cells highlighted |
| DevTools Network | `essentia-wasm.es.js` only appears after switching to Essentia |

---

## Expansion Roadmap

- **Chord detection** — add `ChordDetector.ts`, wire `ChordsDetector` from essentia.js
- **Instrument classification** — Meyda `mfcc` features into a simple ML classifier
- **Artist fingerprinting** — `AudioFingerprinter.ts` sending spectral peaks to a server API
- **Mood / danceability** — essentia.js ML model descriptors
- **MIDI output** — Web MIDI API as a separate output channel from the analysis pipeline
