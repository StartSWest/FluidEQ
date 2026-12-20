/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IGridToneReading } from 'common/sceneGridCheck';
import { edgeStripsOf, type IGridEdgeReading } from 'common/sceneGridEdges';
import type { IGridLevelReading } from 'common/sceneGridHeights';
import type { IScenePack } from 'common/scenePacks';
import { createSpectrumFullTexels } from 'common/sceneSpectrumFull';
import { createStudioSignalBuffers } from '../studio/studioSignals';
import {
  columnChanges,
  edgeCoverage,
  fillLevelSpectrum,
  fillToneSpectrum,
  levelReach,
  litPlace,
  luminanceOf,
  tiltSpectrum,
} from './sceneGridReading';
import {
  GRID_FULL_DATA,
  fillLevelSpectrumFull,
  fillToneSpectrumFull,
  tiltSpectrumFull,
} from './sceneGridReadingFull';
import type { ISceneFrame } from './sceneGl';
import { STILL_FRAME_MS, type TFrameRun } from './sceneShowcaseRun';
import { watchDraws, type IBuiltScene } from './sceneStillKeep';
import type {
  TSceneStillRefusal,
  TSceneStillRequest,
} from './sceneStillMessages';
import { createSceneTuner } from './sceneTuner';

/**
 * The grid check as the scene still worker runs it (`sceneStill.worker.ts`):
 * the scene played a pure tone at a time, then the whole band at a level at
 * a time, and the same instant without either, each drawn at every case the
 * window asked for and read back in the task that drew it
 * (`sceneGridReading.ts` says where a tone lit, how high a level rose and
 * how much of the plot past the spectrum moved with it); then, where asked,
 * the tones again with the graph's analyser slope tipping them.
 *
 * Every tone is a scene built afresh. A scene keeps the spectrum it heard
 * in more than one place - the slow copy, its own response's easing, a 3D
 * world's - and one tone played after another left the last one's glow in
 * the next one's frame: a scene asked about 200 Hz still lit at 100. Built
 * again, each tone is heard from nothing, as the frame without one is, and
 * the two differ in the tone alone.
 */

type TGridRequest = Extract<TSceneStillRequest, { kind: 'grid' }>;
type TGridDrawCase = TGridRequest['cases'][number];

/** A scene built on the worker's context, or why not. */
export type TGridBuilt =
  ({ ok: true } & IBuiltScene) | { ok: false; log?: string };

/**
 * How long each tone plays before it is drawn: past the slow spectrum's
 * release many times over, and past the easing of a bar that climbs at the
 * pace music asks of it.
 */
const TONE_SECONDS = 2.5;

/**
 * What the rest of the frame says while a tone plays, the same with it and
 * without: something is sounding, at an even level across the bands. A
 * scene that lights its spectrum only while it hears a level would read as
 * dark under a reading of nothing, and the tone's place is the only thing
 * that differs between the two frames either way.
 */
const HEARD_LEVEL = 0.5;
const HEARD_BANDS = [0.3, 0.3, 0.3] as const;

/** The postage stamp the tone plays on: its easings are in time, not pixels. */
const STAMP_WIDTH = 64;
const STAMP_HEIGHT = 36;

/**
 * What the spectra hold while the scene is played - a tone, a level,
 * nothing - in `uSpectrum` and in the whole spectrum (`uSpectrumFull`) alike.
 */
type TSounding = (spectrum: Uint8Array, full: Uint8Array) => void;

const silence: TSounding = (spectrum, full) => {
  fillToneSpectrum(spectrum);
  fillToneSpectrumFull(full);
};

/**
 * `sounding` through the scene's own response, as `silenceRun` plays
 * silence (`sceneShowcaseRun.ts`).
 */
const toneRun = (
  pack: IScenePack,
  accent: readonly [number, number, number],
  daylight: number,
  sounding: TSounding,
): TFrameRun => {
  const buffers = createStudioSignalBuffers();
  const spectrumFull = {
    texels: createSpectrumFullTexels(),
    data: GRID_FULL_DATA,
  };
  sounding(buffers.spectrum, spectrumFull.texels);
  const tuner = createSceneTuner();
  const base = Object.fromEntries(
    pack.params.map((param) => [param.id, param.value]),
  );
  const frames = Math.ceil((TONE_SECONDS * 1000) / STILL_FRAME_MS) + 1;
  let index = 0;
  return () => {
    if (index >= frames) {
      return undefined;
    }
    const heard: ISceneFrame = {
      timeSeconds: (index * STILL_FRAME_MS) / 1000,
      deltaMs: STILL_FRAME_MS,
      level: HEARD_LEVEL,
      beat: 0,
      bands: HEARD_BANDS,
      musicAccent: [0, 0],
      musicRun: [0, 0],
      accent,
      fade: 1,
      spectrum: buffers.spectrum,
      spectrumFull,
      waveform: buffers.waveform,
      params: {},
    };
    index += 1;
    return tuner.apply(heard, STILL_FRAME_MS, pack, base, undefined, daylight);
  };
};

/**
 * The tone (or nothing) played to a fresh build of the scene, and the last
 * instant drawn at every case, as each case's luminance. Undefined when the
 * scene was given up on; `log` when it would not build.
 */
const drawTone = async (
  build: () => Promise<TGridBuilt>,
  request: TGridRequest,
  cases: readonly TGridDrawCase[],
  refuse: (reason: TSceneStillRefusal) => void,
  sounding: TSounding,
): Promise<Float32Array[] | { log?: string }> => {
  const built = await build();
  if (!built.ok) {
    return built.log === undefined ? {} : { log: built.log };
  }
  const { gl, program } = built;
  try {
    const watch = watchDraws(gl, program, refuse);
    const run = toneRun(
      request.pack,
      request.accent,
      request.daylight,
      sounding,
    );
    const rect = cases[0]?.spectrumRect;
    let last: ISceneFrame | undefined;
    for (let frame = run(); frame; frame = run()) {
      last = rect ? { ...frame, spectrumRect: rect } : frame;
      if (!watch(last, STAMP_WIDTH, STAMP_HEIGHT)) {
        return {};
      }
    }
    if (!last) {
      return {};
    }
    const largest = Math.max(
      ...cases.map(({ width, height }) => width * height),
    );
    const pixels = new Uint8Array(largest * 4);
    const drawn: Float32Array[] = [];
    const every = cases.every(({ width, height, spectrumRect }) => {
      // The same instant again at no elapsed time: what the stamp reached.
      if (!watch({ ...last, deltaMs: 0, spectrumRect }, width, height)) {
        return false;
      }
      // Read in the task that drew it: without a preserved buffer the frame
      // is only guaranteed to be there until this task ends.
      const read = pixels.subarray(0, width * height * 4);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, read);
      const luminance = new Float32Array(width * height);
      luminanceOf(read, luminance);
      drawn.push(luminance);
      return true;
    });
    return every ? drawn : {};
  } finally {
    program.dispose();
  }
};

export interface IStillGridResult {
  /** For each case, each tone in the order asked: where it lit. */
  readings?: IGridToneReading[][];
  /** For each case, each level in the order asked: how far up it reached. */
  levelReadings?: IGridLevelReading[][];
  /** For each case, each strip past the spectrum: how much of it moved. */
  edgeReadings?: IGridEdgeReading[][];
  /** For each slope case, each tone in the order asked: where it lit. */
  slopeReadings?: IGridToneReading[][];
  log?: string;
}

/** The most of each strip any level moved: a scene answers loud music most. */
const keepMost = (
  kept: IGridEdgeReading[],
  read: readonly IGridEdgeReading[],
) =>
  read.forEach(({ side, covered }) => {
    const before = kept.find((edge) => edge.side === side);
    if (!before) {
      kept.push(covered === undefined ? { side } : { side, covered });
    } else if (
      covered !== undefined &&
      (before.covered === undefined || covered > before.covered)
    ) {
      before.covered = covered;
    }
  });

export const measureGrid = async (
  build: () => Promise<TGridBuilt>,
  request: TGridRequest,
  refuse: (reason: TSceneStillRefusal) => void,
  progress: (done: number, total: number) => void,
): Promise<IStillGridResult> => {
  const levels = request.levels ?? [];
  const slopeCases = (request.slope?.cases ?? []).flatMap((at) => {
    const drawn = request.cases[at];
    return drawn ? [{ at, drawn }] : [];
  });
  const slopeTones = slopeCases.length > 0 ? request.tones.length : 0;
  const total = request.tones.length + levels.length + slopeTones + 1;
  const without = await drawTone(
    build,
    request,
    request.cases,
    refuse,
    silence,
  );
  if (!Array.isArray(without)) {
    return without;
  }
  progress(1, total);
  const readings: IGridToneReading[][] = request.cases.map(() => []);
  // One after another: each is a build of its own on the one context.
  for (let index = 0; index < request.tones.length; index += 1) {
    const hz = request.tones[index];
    // eslint-disable-next-line no-await-in-loop -- one build at a time on the shared context
    const withTone = await drawTone(
      build,
      request,
      request.cases,
      refuse,
      (spectrum, full) => {
        fillToneSpectrum(spectrum, hz);
        fillToneSpectrumFull(full, hz);
      },
    );
    if (!Array.isArray(withTone)) {
      return withTone;
    }
    request.cases.forEach(({ width, height, spectrumRect }, at) => {
      const lit = litPlace(
        columnChanges(without[at], withTone[at], width, height),
        spectrumRect,
      );
      readings[at].push(lit ? { hz, lit } : { hz });
    });
    progress(index + 2, total);
  }
  const result: IStillGridResult = { readings };
  if (request.levels !== undefined) {
    const levelReadings: IGridLevelReading[][] = request.cases.map(() => []);
    const edgeReadings: IGridEdgeReading[][] = request.cases.map(() => []);
    for (let index = 0; index < levels.length; index += 1) {
      const db = levels[index];
      // eslint-disable-next-line no-await-in-loop -- one build at a time on the shared context
      const withLevel = await drawTone(
        build,
        request,
        request.cases,
        refuse,
        (spectrum, full) => {
          fillLevelSpectrum(spectrum, db);
          fillLevelSpectrumFull(full, db);
        },
      );
      if (!Array.isArray(withLevel)) {
        return withLevel;
      }
      request.cases.forEach(({ width, height, spectrumRect, range }, at) => {
        const reach = levelReach(
          without[at],
          withLevel[at],
          width,
          height,
          spectrumRect,
        );
        levelReadings[at].push(reach === undefined ? { db } : { db, reach });
        keepMost(
          edgeReadings[at],
          edgeStripsOf(range, spectrumRect).map((strip) => {
            const covered = edgeCoverage(
              without[at],
              withLevel[at],
              width,
              height,
              spectrumRect,
              strip,
            );
            return covered === undefined
              ? { side: strip.side }
              : { side: strip.side, covered };
          }),
        );
      });
      progress(request.tones.length + index + 2, total);
    }
    result.levelReadings = levelReadings;
    result.edgeReadings = edgeReadings;
  }
  const slope = request.slope?.dbPerOctave;
  if (slope === undefined || slopeCases.length === 0) {
    return result;
  }
  // Silence is not tipped (the slope lets go of the floor), so the frames
  // without a tone are the ones already drawn at the same cases.
  const drawnCases = slopeCases.map(({ drawn }) => drawn);
  const slopeReadings: IGridToneReading[][] = slopeCases.map(() => []);
  for (let index = 0; index < request.tones.length; index += 1) {
    const hz = request.tones[index];
    // eslint-disable-next-line no-await-in-loop -- one build at a time on the shared context
    const withTone = await drawTone(
      build,
      request,
      drawnCases,
      refuse,
      (spectrum, full) => {
        fillToneSpectrum(spectrum, hz);
        tiltSpectrum(spectrum, slope);
        tiltSpectrumFull(full, slope, fillToneSpectrumFull(full, hz));
      },
    );
    if (!Array.isArray(withTone)) {
      return withTone;
    }
    slopeCases.forEach(({ at, drawn }, slopeAt) => {
      const lit = litPlace(
        columnChanges(
          without[at],
          withTone[slopeAt],
          drawn.width,
          drawn.height,
        ),
        drawn.spectrumRect,
      );
      slopeReadings[slopeAt].push(lit ? { hz, lit } : { hz });
    });
    progress(request.tones.length + levels.length + index + 2, total);
  }
  result.slopeReadings = slopeReadings;
  return result;
};
