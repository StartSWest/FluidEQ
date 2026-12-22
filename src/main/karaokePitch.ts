/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { app, ipcMain } from 'electron';
import fs from 'fs';
import path from 'path';
import log from 'electron-log';
import ort, { onInferenceInvalidated } from './nativeInference';
import { separationFft } from '../common/karaoke/separationDsp';
import { isSeparationLoaded, separationWeightBytes } from './karaokeSeparation';
import onWindowMessage from './ipc/windowMessages';
import { saveDownload } from './modelDownload';
import createModelTurns from './modelTurns';

/**
 * Vocal pitch detection with isolated native inference: RMVPE first, SwiftF0 always.
 *
 * RMVPE is the tracker the voice-conversion world standardised on — trained
 * to find a singing voice's pitch through noise and residue, which is exactly
 * what a separated stem still is. It is 361MB from Hugging Face, downloaded
 * once to disk. SwiftF0 is 398KB of MIT ONNX bundled inside the installer:
 * the answer when the download has not happened yet, is refused, or fails —
 * pitch detection works on a fresh offline install and gets better online.
 *
 * Both contracts were mapped empirically before integration:
 *  - SwiftF0: raw 16kHz audio [1,N] → pitch_hz + confidence per 256-sample
 *    hop. A 440Hz sine reads 437.5 at 0.99.
 *  - RMVPE: log-mel [1,128,T] (T a multiple of 32, hop 160) → salience
 *    [1,T,360] over 20-cent bins. The mel filterbank is HTK, not slaney —
 *    measured, not assumed: slaney decoded a 440Hz sine as 328Hz, HTK as
 *    439.6 at 0.87, with 220 and 110 confirming.
 */

// The author's own revision, and what the file is to the byte
// (`karaokeSeparation.ts`).
const RMVPE_URL =
  'https://huggingface.co/lj1995/VoiceConversionWebUI/resolve/e6d0c1a17da07c33557852f9dfa2bd44cc75737d/rmvpe.onnx';
const RMVPE_SHA256 =
  '5370e71ac80af8b4b7c793d27efd51fd8bf962de3a7ede0766dac0befa3660fd';

const modelDir = () => path.join(app.getPath('userData'), 'karaoke-models');
const rmvpePath = () => path.join(modelDir(), 'rmvpe.onnx');

/** Size of a weight file, or 0 when it is not on disk. */
export const fileBytes = (target: string): number => {
  try {
    return fs.statSync(target).size;
  } catch {
    return 0;
  }
};

const swiftPath = () =>
  path.join(
    app.isPackaged
      ? path.join(process.resourcesPath, 'assets')
      : path.join(__dirname, '../../assets'),
    'models/swift-f0.onnx',
  );

const SR = 16_000;
const RMVPE_HOP = 160;
const RMVPE_FFT = 1024;
const MELS = 128;
const FMIN = 30;
const FMAX = 8_000;
/** First cent bin's centre; bins step by 20 cents. From the RMVPE reference. */
const CENTS_FIRST = 1997.3794084376191;
/** U-Net frames per inference; a multiple of 32, ~32 seconds of audio. */
const CHUNK_FRAMES = 3_200;

type TOnnxSession = {
  release: () => Promise<void>;
  run: (
    feeds: Record<string, unknown>,
  ) => Promise<Record<string, { data: Float32Array; dims: readonly number[] }>>;
};

let rmvpeSession: TOnnxSession | undefined;
let swiftSession: TOnnxSession | undefined;
const turns = createModelTurns('Pitch detection is already running');
onInferenceInvalidated(() => {
  rmvpeSession = undefined;
  swiftSession = undefined;
});

/** HTK mel filter bank over the 513 FFT bins, built once. */
let melBankCache: Float64Array[] | undefined;
const melBank = (): Float64Array[] => {
  if (melBankCache) {
    return melBankCache;
  }
  const hzToMel = (hz: number) => 2595 * Math.log10(1 + hz / 700);
  const melToHz = (mel: number) => 700 * (10 ** (mel / 2595) - 1);
  const bins = RMVPE_FFT / 2 + 1;
  const centres = Array.from({ length: MELS + 2 }, (_, index) =>
    melToHz(
      hzToMel(FMIN) + ((hzToMel(FMAX) - hzToMel(FMIN)) * index) / (MELS + 1),
    ),
  );
  melBankCache = Array.from({ length: MELS }, (_, m) => {
    const weights = new Float64Array(bins);
    for (let k = 0; k < bins; k += 1) {
      const hz = (k * SR) / RMVPE_FFT;
      const lower = (hz - centres[m]) / (centres[m + 1] - centres[m]);
      const upper = (centres[m + 2] - hz) / (centres[m + 2] - centres[m + 1]);
      const value = Math.max(0, Math.min(lower, upper));
      weights[k] = (value * 2) / (centres[m + 2] - centres[m]);
    }
    return weights;
  });
  return melBankCache;
};

/** Log-mel of the whole take, laid out [mel][frame]. */
const melSpectrogram = (samples: Float32Array) => {
  const window = new Float64Array(RMVPE_FFT);
  for (let i = 0; i < RMVPE_FFT; i += 1) {
    window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / RMVPE_FFT);
  }
  const pad = RMVPE_FFT / 2;
  const padded = new Float64Array(samples.length + pad * 2);
  padded.set(samples, pad);
  for (let i = 0; i < pad; i += 1) {
    padded[pad - 1 - i] = samples[Math.min(i + 1, samples.length - 1)] ?? 0;
    padded[pad + samples.length + i] =
      samples[Math.max(samples.length - 2 - i, 0)] ?? 0;
  }
  const frames = 1 + Math.floor(samples.length / RMVPE_HOP);
  const bank = melBank();
  const mel = new Float32Array(MELS * frames);
  const real = new Float64Array(RMVPE_FFT);
  const imaginary = new Float64Array(RMVPE_FFT);
  const power = new Float64Array(RMVPE_FFT / 2 + 1);
  for (let frame = 0; frame < frames; frame += 1) {
    const offset = frame * RMVPE_HOP;
    for (let i = 0; i < RMVPE_FFT; i += 1) {
      real[i] = (padded[offset + i] ?? 0) * window[i];
      imaginary[i] = 0;
    }
    separationFft(real, imaginary, false);
    for (let k = 0; k <= RMVPE_FFT / 2; k += 1) {
      power[k] = real[k] * real[k] + imaginary[k] * imaginary[k];
    }
    for (let m = 0; m < MELS; m += 1) {
      let sum = 0;
      const weights = bank[m];
      for (let k = 0; k <= RMVPE_FFT / 2; k += 1) {
        if (weights[k] !== 0) {
          sum += weights[k] * power[k];
        }
      }
      mel[m * frames + frame] = Math.log(Math.max(sum, 1e-5));
    }
  }
  return { mel, frames };
};

/** Salience [T,360] → f0 and confidence per frame, RMVPE's own decode. */
const decodeSalience = (
  salience: Float32Array,
  frames: number,
  f0: Float32Array,
  confidence: Float32Array,
  targetOffset: number,
) => {
  for (let t = 0; t < frames; t += 1) {
    let best = 0;
    let bestIndex = 0;
    for (let i = 0; i < 360; i += 1) {
      const value = salience[t * 360 + i];
      if (value > best) {
        best = value;
        bestIndex = i;
      }
    }
    confidence[targetOffset + t] = best;
    if (best < 0.03) {
      f0[targetOffset + t] = 0;
    } else {
      let weighted = 0;
      let total = 0;
      const from = Math.max(0, bestIndex - 4);
      const to = Math.min(359, bestIndex + 4);
      for (let i = from; i <= to; i += 1) {
        const value = salience[t * 360 + i];
        weighted += value * (20 * i + CENTS_FIRST);
        total += value;
      }
      f0[targetOffset + t] = 10 * 2 ** (weighted / total / 1200);
    }
  }
};

/**
 * Download RMVPE once, reporting bytes to the renderer. Written as it arrives
 * under a temporary name and renamed, so a crash mid-write cannot leave a
 * truncated file that looks cached forever after (`modelDownload.ts`).
 */
const ensureRmvpe = async (
  onBytes: (received: number, total: number) => void,
  signal: AbortSignal,
): Promise<string> => {
  const target = rmvpePath();
  if (fs.existsSync(target)) {
    return target;
  }
  await fs.promises.mkdir(modelDir(), { recursive: true });
  // Announce the fetch before waiting on DNS, TLS, or the first response byte.
  // Without this, a slow connection left the Maker on a generic analysis bar
  // and the model appeared not to be downloading at all.
  onBytes(0, 0);
  const response = await fetch(RMVPE_URL, { signal });
  if (!response.ok || !response.body) {
    throw new Error(`RMVPE download failed (${response.status}).`);
  }
  const isKept = await saveDownload({
    body: response.body,
    total: Number(response.headers.get('content-length') ?? 0),
    target,
    onBytes,
    accept: (sha256) => sha256 === RMVPE_SHA256,
  });
  if (!isKept) {
    throw new Error('The pitch model is not the one FluidEQ was made for.');
  }
  return target;
};

const runRmvpe = async (
  samples: Float32Array,
  onProgress: (fraction: number) => void,
  assertCurrent: () => void,
) => {
  if (!rmvpeSession) {
    // The same backend ladder separation climbs: WebGPU carried that model
    // fourteen times faster than CPU on this machine, and RMVPE is the same
    // kind of network. Whichever rung loads is logged, so a slow run says
    // why it is slow.
    const backends = ['webgpu', 'dml', 'cpu'];
    let lastError: unknown;
    for (let index = 0; index < backends.length; index += 1) {
      assertCurrent();
      try {
        // eslint-disable-next-line no-await-in-loop -- one backend at a time, and the first that loads is the one kept
        rmvpeSession = (await ort.InferenceSession.create(rmvpePath(), {
          executionProviders: [backends[index]],
        })) as TOnnxSession;
        log.info(`[karaoke][pitch] RMVPE session on ${backends[index]}`);
        break;
      } catch (error) {
        lastError = error;
      }
    }
    if (!rmvpeSession) {
      throw lastError;
    }
  }
  assertCurrent();
  const { mel, frames } = melSpectrogram(samples);
  const f0 = new Float32Array(frames);
  const confidence = new Float32Array(frames);
  for (let start = 0; start < frames; start += CHUNK_FRAMES) {
    assertCurrent();
    const chunk = Math.min(CHUNK_FRAMES, frames - start);
    // The U-Net's stride demands a multiple of 32; the tail pads with the
    // silence value and the padded frames are simply not read back.
    const paddedFrames = Math.ceil(chunk / 32) * 32;
    const feed = new Float32Array(MELS * paddedFrames).fill(Math.log(1e-5));
    for (let m = 0; m < MELS; m += 1) {
      feed.set(
        mel.subarray(m * frames + start, m * frames + start + chunk),
        m * paddedFrames,
      );
    }
    // eslint-disable-next-line no-await-in-loop -- one chunk at a time through the one session, its answer written before the next is fed
    const output = await rmvpeSession.run({
      input: new ort.Tensor('float32', feed, [1, MELS, paddedFrames]),
    });
    decodeSalience(output.output.data, chunk, f0, confidence, start);
    onProgress(Math.min(1, (start + chunk) / frames));
  }
  return {
    pitchHz: f0,
    confidence,
    hopSeconds: RMVPE_HOP / SR,
    voicedThreshold: 0.5,
    model: 'rmvpe' as const,
  };
};

const runSwift = async (samples: Float32Array, assertCurrent: () => void) => {
  assertCurrent();
  if (!swiftSession) {
    swiftSession = (await ort.InferenceSession.create(swiftPath(), {
      executionProviders: ['cpu'],
    })) as TOnnxSession;
    log.info('[karaoke][pitch] SwiftF0 session ready');
  }
  assertCurrent();
  const output = await swiftSession.run({
    input_audio: new ort.Tensor('float32', samples, [1, samples.length]),
  });
  return {
    pitchHz: output.pitch_hz.data,
    confidence: output.confidence.data,
    hopSeconds: 256 / SR,
    voicedThreshold: 0.9,
    model: 'swift-f0' as const,
  };
};

export const registerKaraokePitch = () => {
  ipcMain.handle('karaoke-pitch-f0', (event, samples: Float32Array) =>
    turns.run(event, async (assertCurrent, signal) => {
      // The byte counts travel with the fraction rather than being thrown away
      // here. `ensureRmvpe` has always measured them — it needs them to compute
      // the fraction at all — but only the fraction crossed the IPC boundary, so
      // the renderer could draw a bar and could not say what was being fetched
      // or how big it is. That is 361MB of silence on the slowest thing the app
      // ever does. See KaraokeMakerDownloadDetails for what the other side
      // builds out of them.
      const report = (
        stage: string,
        fraction: number,
        bytes?: { loadedBytes: number; totalBytes: number; file: string },
      ) => {
        assertCurrent();
        if (!event.sender.isDestroyed()) {
          event.sender.send('karaoke-pitch-progress', {
            stage,
            fraction,
            ...bytes,
          });
        }
      };
      try {
        try {
          await ensureRmvpe(
            (received, total) =>
              report('download', total > 0 ? received / total : 0, {
                loadedBytes: received,
                totalBytes: total,
                file: 'rmvpe.onnx',
              }),
            signal,
          );
        } catch (error) {
          assertCurrent();
          // The bundled tracker still produces a melody, but the failed optional
          // download must reach the renderer. Swallowing it here made an offline
          // run look completely successful and gave the user nothing to retry.
          log.warn(
            '[karaoke][pitch] RMVPE download failed, using SwiftF0',
            error,
          );
          return {
            ...(await runSwift(samples, assertCurrent)),
            rmvpeDownloadFailed: true,
          };
        }
        try {
          assertCurrent();
          return await runRmvpe(
            samples,
            (fraction) => report('detect', fraction),
            assertCurrent,
          );
        } catch (error) {
          assertCurrent();
          // A downloaded model can still be unsupported by the available ONNX
          // backend. That is a runtime fallback, not a failed download.
          log.warn('[karaoke][pitch] RMVPE unavailable, using SwiftF0', error);
          return await runSwift(samples, assertCurrent);
        }
      } catch (error) {
        if (!signal.aborted) {
          log.warn('[karaoke][pitch] pitch detection failed', error);
        }
        throw error;
      }
    }),
  );
  onWindowMessage('karaoke-pitch-cancel', turns.cancel);
  // What is actually sitting in RAM right now, for the memory panel's
  // release affordance — the renderer cannot see main's sessions otherwise.
  //
  // The byte counts are the weight files these sessions were created from,
  // measured on disk rather than guessed at: an ONNX session's resident cost
  // is dominated by its weights, and no runtime here will report its own
  // footprint. A file that is missing reports nothing instead of zero.
  ipcMain.handle('karaoke-models-status', () => ({
    separation: {
      loaded: isSeparationLoaded(),
      bytes: separationWeightBytes(),
    },
    pitch: {
      loaded: rmvpeSession !== undefined || swiftSession !== undefined,
      bytes:
        (rmvpeSession ? fileBytes(rmvpePath()) : 0) +
        (swiftSession ? fileBytes(swiftPath()) : 0),
      downloadedBytes: fileBytes(rmvpePath()),
    },
  }));
  onWindowMessage('karaoke-pitch-release', () => {
    if (turns.isRunning()) {
      return;
    }
    const sessions = [rmvpeSession, swiftSession];
    rmvpeSession = undefined;
    swiftSession = undefined;
    sessions.forEach((session) => {
      session
        ?.release()
        .catch((error) => log.warn('Could not release pitch model', error));
    });
    log.info('[karaoke][pitch] sessions released');
  });
};
