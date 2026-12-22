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
import {
  SEPARATION_CHUNK_SAMPLES,
  SEPARATION_FRAMES,
  SEPARATION_FREQ_BINS,
  SEPARATION_PACKED_ROWS,
  SEPARATION_STEP_SAMPLES,
  separationApplyMask,
  separationHammingWindow,
  separationIstft,
  separationNormalisationGain,
  separationPackedRow,
  separationStft,
} from '../common/karaoke/separationDsp';
import onWindowMessage from './ipc/windowMessages';
import { registerKaraokeStems } from './karaokeStems';
import { saveDownload } from './modelDownload';
import createModelTurns from './modelTurns';

/**
 * Vocal separation, with native ONNX calls isolated in a utility process.
 *
 * It lived in a renderer worker on onnxruntime-web first, and that version is
 * gone for a reason worth recording: session creation died with a bare
 * Emscripten abort — a number, no message, nothing on the console, identical
 * on the WebGPU and plain-WASM paths — and a production Emscripten build
 * strips the assertions that would have said why. Meanwhile the same model on
 * the same machine ran perfectly on the native runtime: 0.82 s per 11 s chunk
 * on WebGPU against 12.4 s on CPU, measured before any of this was wired in.
 * An opaque runtime that fails silently lost to a native one that was already
 * proven, and inference moved here.
 *
 * The renderer still does everything except inference: decoding, the WAV
 * encode, and the UI. What crosses the IPC boundary is four Float32 channels
 * in and four out, plus progress events.
 */

// The author's own revision, and what each of its files is to the byte: the
// newest one was asked for before, whatever anybody had put there since.
const MODEL_BASE =
  'https://huggingface.co/silverdaw/mel-band-roformer-vocals-onnx/resolve/6baa633eadde3c111041a81a28ed6245f19858ae';
const MODEL_FILE = 'syhft_core_folded_fp16_webgpu.onnx';
const WEIGHTS_FILE = `${MODEL_FILE}.data`;
const MODEL_SHA256: Readonly<Record<string, string>> = {
  [MODEL_FILE]:
    'dde2bfe8f85d2c12efa24ce4d45cc13e8709b8a72e277a93f130d496d948e918',
  [WEIGHTS_FILE]:
    'b08cfc80905e3560a4dd5d30f641299a47dd96d309ebbe9524d9d6c9d2a0356f',
};

/** Where the two model files live on disk, downloaded once and kept. */
const modelDir = () => path.join(app.getPath('userData'), 'karaoke-models');

type TOnnxSession = {
  release?: () => Promise<void> | void;
  run: (
    feeds: Record<string, unknown>,
  ) => Promise<Record<string, { data: Float32Array }>>;
};

let session: TOnnxSession | undefined;
let sessionBackend = '';
onInferenceInvalidated(() => {
  session = undefined;
  sessionBackend = '';
});

/** Whether the separation network is resident right now. */
export const isSeparationLoaded = () => session !== undefined;

/**
 * The two files this network is made of, measured on disk.
 *
 * Both, always: the graph without its external weights is a 5MB file that
 * fails at session creation, so reporting the graph alone would describe a
 * five-megabyte model that is in fact seven hundred.
 */
export const separationWeightBytes = (): number =>
  [MODEL_FILE, WEIGHTS_FILE].reduce((total, name) => {
    try {
      return total + fs.statSync(path.join(modelDir(), name)).size;
    } catch {
      return total;
    }
  }, 0);
// One split at a time, and Cancel reaches all of it: the model's download as
// much as the chunks. A release request asks it too, so it cannot pull the
// session out from under a run.
const turns = createModelTurns('Vocal separation is already running');

/**
 * Fetch one model file to disk if it is not already there.
 *
 * Written chunk by chunk as it arrives, never streamed through `pipeline` —
 * fetch + pipeline crashes inside Node's HTTP parser when the disk is slower
 * than the socket, and the failure arrives after every byte has been
 * received, which looks exactly like a flaky mirror and is not. See
 * `modelDownload.ts` for how, and for why it is not read whole any more.
 */
const ensureFile = async (
  name: string,
  onBytes: (received: number, total: number) => void,
  signal: AbortSignal,
): Promise<string> => {
  const target = path.join(modelDir(), name);
  if (fs.existsSync(target)) {
    return target;
  }
  await fs.promises.mkdir(modelDir(), { recursive: true });
  const response = await fetch(`${MODEL_BASE}/${name}`, { signal });
  if (!response.ok || !response.body) {
    throw new Error(`Separation model download failed (${response.status}).`);
  }
  const isKept = await saveDownload({
    body: response.body,
    total: Number(response.headers.get('content-length') ?? 0),
    target,
    onBytes,
    accept: (sha256) => sha256 === MODEL_SHA256[name],
  });
  if (!isKept) {
    throw new Error(
      'The separation model is not the one FluidEQ was made for.',
    );
  }
  return target;
};

/**
 * The inference session, created once and kept.
 *
 * The weights file is found by the runtime itself: ONNX external data is
 * resolved relative to the model path, so keeping both files in one directory
 * under their original names is the entire wiring. Backends are tried in the
 * order the bench ranked them — WebGPU at 0.82 s per chunk, DirectML at
 * 11.5 s, CPU at 12.4 s — and the one that loads is reported to the renderer
 * so a slow run can say why it is slow.
 */
const loadSession = async (
  modelPath: string,
  assertCurrent: () => void,
): Promise<TOnnxSession> => {
  if (session) {
    return session;
  }
  let lastError: unknown;
  const backends = ['webgpu', 'dml', 'cpu'];
  for (let index = 0; index < backends.length; index += 1) {
    assertCurrent();
    try {
      // eslint-disable-next-line no-await-in-loop -- one backend at a time, and the first that loads is the one kept
      session = (await ort.InferenceSession.create(modelPath, {
        executionProviders: [backends[index]],
      })) as TOnnxSession;
      sessionBackend = backends[index];
      log.info(`[karaoke][separation] session on ${sessionBackend}`);
      return session;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(
    `The separation model could not be loaded. ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`,
  );
};

interface ISeparateRequest {
  left: Float32Array;
  right: Float32Array;
}

/** The full chunk loop, identical in shape to the bench that validated it. */
const separate = async (
  request: ISeparateRequest,
  onProgress: (fraction: number) => void,
  assertCurrent: () => void,
) => {
  const modelPath = path.join(modelDir(), MODEL_FILE);
  const loaded = await loadSession(modelPath, assertCurrent);
  assertCurrent();
  const { left, right } = request;
  const total = left.length;

  const gain = separationNormalisationGain(left, right);
  const vocalsLeft = new Float64Array(total);
  const vocalsRight = new Float64Array(total);
  const weightSum = new Float64Array(total);
  const taper = separationHammingWindow(SEPARATION_CHUNK_SAMPLES);
  const feed = new Float32Array(SEPARATION_PACKED_ROWS * SEPARATION_FRAMES * 2);
  const chunkLeft = new Float64Array(SEPARATION_CHUNK_SAMPLES);
  const chunkRight = new Float64Array(SEPARATION_CHUNK_SAMPLES);

  const starts: number[] = [];
  for (let start = 0; start < total; start += SEPARATION_STEP_SAMPLES) {
    starts.push(start);
  }

  for (let index = 0; index < starts.length; index += 1) {
    assertCurrent();
    const start = starts[index];
    chunkLeft.fill(0);
    chunkRight.fill(0);
    for (let i = 0; i < SEPARATION_CHUNK_SAMPLES && start + i < total; i += 1) {
      chunkLeft[i] = left[start + i] * gain;
      chunkRight[i] = right[start + i] * gain;
    }
    const spectra = [separationStft(chunkLeft), separationStft(chunkRight)];
    for (let channel = 0; channel < 2; channel += 1) {
      const source = spectra[channel];
      for (let bin = 0; bin < SEPARATION_FREQ_BINS; bin += 1) {
        const row = separationPackedRow(channel, bin);
        for (let frame = 0; frame < SEPARATION_FRAMES; frame += 1) {
          const targetIndex = (row * SEPARATION_FRAMES + frame) * 2;
          const sourceIndex = frame * SEPARATION_FREQ_BINS + bin;
          feed[targetIndex] = source.real[sourceIndex];
          feed[targetIndex + 1] = source.imaginary[sourceIndex];
        }
      }
    }
    // eslint-disable-next-line no-await-in-loop -- one chunk at a time through the one session, its answer written before the next is fed
    const output = await loaded.run({
      stft_repr: new ort.Tensor('float32', feed, [
        1,
        SEPARATION_PACKED_ROWS,
        SEPARATION_FRAMES,
        2,
      ]),
    });
    const mask = output.masks.data;
    for (let channel = 0; channel < 2; channel += 1) {
      const source = spectra[channel];
      const maskReal = new Float32Array(
        SEPARATION_FRAMES * SEPARATION_FREQ_BINS,
      );
      const maskImaginary = new Float32Array(
        SEPARATION_FRAMES * SEPARATION_FREQ_BINS,
      );
      for (let bin = 0; bin < SEPARATION_FREQ_BINS; bin += 1) {
        const row = separationPackedRow(channel, bin);
        for (let frame = 0; frame < SEPARATION_FRAMES; frame += 1) {
          const packed = (row * SEPARATION_FRAMES + frame) * 2;
          const target = frame * SEPARATION_FREQ_BINS + bin;
          maskReal[target] = mask[packed];
          maskImaginary[target] = mask[packed + 1];
        }
      }
      separationApplyMask(source, maskReal, maskImaginary);
    }
    const stemLeft = separationIstft(
      spectra[0].real,
      spectra[0].imaginary,
      SEPARATION_CHUNK_SAMPLES,
    );
    const stemRight = separationIstft(
      spectra[1].real,
      spectra[1].imaginary,
      SEPARATION_CHUNK_SAMPLES,
    );
    for (let i = 0; i < SEPARATION_CHUNK_SAMPLES && start + i < total; i += 1) {
      const weight = taper[i];
      vocalsLeft[start + i] += stemLeft[i] * weight;
      vocalsRight[start + i] += stemRight[i] * weight;
      weightSum[start + i] += weight;
    }
    onProgress((index + 1) / starts.length);
  }

  const outVocalsLeft = new Float32Array(total);
  const outVocalsRight = new Float32Array(total);
  const outMusicLeft = new Float32Array(total);
  const outMusicRight = new Float32Array(total);
  for (let i = 0; i < total; i += 1) {
    const weight = (weightSum[i] > 1e-6 ? weightSum[i] : 1) * gain;
    const vocalLeft = vocalsLeft[i] / weight;
    const vocalRight = vocalsRight[i] / weight;
    outVocalsLeft[i] = vocalLeft;
    outVocalsRight[i] = vocalRight;
    outMusicLeft[i] = left[i] - vocalLeft;
    outMusicRight[i] = right[i] - vocalRight;
  }
  return {
    vocalsLeft: outVocalsLeft,
    vocalsRight: outVocalsRight,
    musicLeft: outMusicLeft,
    musicRight: outMusicRight,
    backend: sessionBackend,
  };
};

/** Wire the channels. Called once from main during startup. */
export const registerKaraokeSeparation = () => {
  registerKaraokeStems();
  ipcMain.handle('karaoke-separate', (event, request: ISeparateRequest) =>
    turns.run(event, async (assertCurrent, signal) => {
      const report = (stage: string, fraction: number) => {
        assertCurrent();
        if (!event.sender.isDestroyed()) {
          event.sender.send('karaoke-separate-progress', { stage, fraction });
        }
      };
      try {
        await ensureFile(MODEL_FILE, () => report('download', 0.01), signal);
        await ensureFile(
          WEIGHTS_FILE,
          (received, totalBytes) =>
            report('download', totalBytes > 0 ? received / totalBytes : 0),
          signal,
        );
        report('separate', 0);
        const result = await separate(
          request,
          (fraction) => report('separate', fraction),
          assertCurrent,
        );
        return result;
      } catch (error) {
        if (!signal.aborted) {
          log.error('[karaoke][separation] failed', error);
        }
        throw error;
      }
    }),
  );
  onWindowMessage('karaoke-separate-cancel', turns.cancel);
  // The model holds GPU memory worth reclaiming once the user has moved on.
  // Releasing is cheap to undo — the files stay on disk and a fresh session
  // loads in seconds — so the renderer may call this freely; a run in flight
  // is the one thing that must never be pulled out from under itself.
  onWindowMessage('karaoke-separate-release', () => {
    if (turns.isRunning() || !session) {
      return;
    }
    Promise.resolve(session.release?.()).catch(() => undefined);
    session = undefined;
    log.info('[karaoke][separation] session released');
  });
};
