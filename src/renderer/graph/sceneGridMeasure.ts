/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IGridToneReading, TGridRect } from 'common/sceneGridCheck';
import type { IGridLevelReading } from 'common/sceneGridHeights';
import type { IScenePack } from 'common/scenePacks';
import { pageAccent, startSceneStillWorker } from './sceneStillClient';
import type {
  ISceneStillVisibility,
  TSceneStillRefusal,
  TSceneStillReply,
  TSceneStillRequest,
} from './sceneStillMessages';
import { isWorkerUncaught, type IWorkerUncaught } from './workerErrors';
import { hearWorkerErrors } from './workerErrorHearing';

/**
 * Where a graph scene lights up for each grid tone (`sceneStillGrid.ts`), in
 * a scene still worker of its own, as the flash measurement runs in one
 * (`sceneFlashMeasure.ts`): it builds the scene once for every tone, which on
 * the shared worker would hold every gallery picture behind it, and it is
 * given up on by ending its worker.
 */

/** One case as it is drawn: the band, at a size of the panel's proportion. */
export interface IGridDrawCase {
  width: number;
  height: number;
  spectrumRect: TGridRect;
}

export interface IGridMeasureOptions {
  /** Ends the measurement: the answer is then `aborted`. */
  signal?: AbortSignal;
  /** Scene builds done so far, from the first second: one per tone and one without. */
  onProgress?: (progress: { done: number; total: number }) => void;
  /** The time of day, 0 night to 100 day. */
  daylight: number;
  /**
   * Levels, in dB under the peak, to read the scene's heights at after the
   * tones (`common/sceneGridHeights.ts`). Absent: heights are not measured.
   */
  levels?: readonly number[];
}

export type TGridMeasurement =
  | {
      ok: true;
      readings: IGridToneReading[][];
      /** For each case, each level in the order asked, where levels were. */
      levelReadings?: IGridLevelReading[][];
    }
  | {
      ok: false;
      reason: 'compile' | 'unavailable' | 'aborted' | TSceneStillRefusal;
      /** For `compile`: the driver's own words. */
      log?: string;
    };

const UNAVAILABLE: TGridMeasurement = { ok: false, reason: 'unavailable' };
const ABORTED: TGridMeasurement = { ok: false, reason: 'aborted' };

/** What a measurement is made with: the real ones, or a test's. */
export interface IGridMeasureParts {
  accent(): readonly [number, number, number];
  startWorker(): Worker;
  /** Whether the page can be seen now, and every change of it. */
  hidden(): boolean;
  onVisibility(listener: () => void, signal: AbortSignal): void;
}

/**
 * The answer, read as the page reads any worker's: exactly a reading per
 * case and per tone, or nothing.
 */
const readingsOf = <TReading>(
  readings: TReading[][] | undefined,
  cases: number,
  tones: number,
) =>
  readings &&
  readings.length === cases &&
  readings.every((tonesRead) => tonesRead.length === tones)
    ? readings
    : undefined;

export const createGridMeasurer =
  (parts: IGridMeasureParts) =>
  (
    pack: IScenePack,
    tones: readonly number[],
    cases: readonly IGridDrawCase[],
    { signal, onProgress, daylight, levels }: IGridMeasureOptions,
  ): Promise<TGridMeasurement> => {
    if (signal?.aborted) {
      return Promise.resolve(ABORTED);
    }
    let worker: Worker;
    try {
      worker = parts.startWorker();
    } catch {
      return Promise.resolve(UNAVAILABLE);
    }
    onProgress?.({
      done: 0,
      total: tones.length + (levels?.length ?? 0) + 1,
    });
    return new Promise((resolve) => {
      const listening = new AbortController();
      let done = false;
      const finish = (answer: TGridMeasurement) => {
        if (done) {
          return;
        }
        done = true;
        listening.abort();
        worker.terminate();
        resolve(answer);
      };
      signal?.addEventListener('abort', () => finish(ABORTED), {
        once: true,
        signal: listening.signal,
      });
      // A covered window draws no frames, and a scene's link waits on them:
      // the worker is told, as the shared one is, and stops waiting.
      const tellVisibility = () => {
        const visibility: ISceneStillVisibility = {
          kind: 'visibility',
          hidden: parts.hidden(),
        };
        worker.postMessage(visibility);
      };
      parts.onVisibility(tellVisibility, listening.signal);
      const errors = hearWorkerErrors('scene still');
      worker.onerror = (event) => {
        errors.failed(event);
        finish(UNAVAILABLE);
      };
      worker.onmessageerror = () => finish(UNAVAILABLE);
      worker.onmessage = ({
        data,
      }: MessageEvent<TSceneStillReply | IWorkerUncaught>) => {
        if (isWorkerUncaught(data)) {
          errors.heard(data.error);
          return;
        }
        if (data.kind === 'grid-progress') {
          onProgress?.({ done: data.done, total: data.total });
          return;
        }
        if (data.kind !== 'grid') {
          return;
        }
        const readings = readingsOf(data.readings, cases.length, tones.length);
        // Asked for, the heights are part of the answer: a reply without
        // them is no more an answer than one missing a tone.
        const levelReadings =
          levels === undefined
            ? undefined
            : readingsOf(data.levelReadings, cases.length, levels.length);
        if (readings && (levels === undefined || levelReadings)) {
          finish({
            ok: true,
            readings,
            ...(levelReadings ? { levelReadings } : {}),
          });
        } else if (data.log !== undefined) {
          finish({ ok: false, reason: 'compile', log: data.log });
        } else if (data.refused) {
          finish({ ok: false, reason: data.refused });
        } else {
          finish(UNAVAILABLE);
        }
      };
      const request: TSceneStillRequest = {
        kind: 'grid',
        id: 1,
        pack,
        accent: parts.accent(),
        daylight,
        tones,
        ...(levels ? { levels } : {}),
        cases,
      };
      try {
        tellVisibility();
        worker.postMessage(request);
      } catch {
        finish(UNAVAILABLE);
      }
    });
  };

/**
 * Where `pack` lights up for each of `tones` at each of `cases`. Never
 * throws: a scene that will not build is `compile` with the driver's words,
 * one this computer gave up on says why, a machine that cannot draw it is
 * `unavailable`, and a measurement given up on `aborted`.
 */
export const measureSceneGrid = createGridMeasurer({
  accent: pageAccent,
  startWorker: startSceneStillWorker,
  hidden: () => document.hidden,
  onVisibility: (listener, signal) =>
    document.addEventListener('visibilitychange', listener, { signal }),
});
