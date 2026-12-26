/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDeEsserSettings } from '../../../common/dsp/deEsser';
import {
  MAX_STEP_MS,
  MOTION,
  moveTreble,
  toward,
} from '../../dsp/deEsserMotion';
import type { ITrebleNow } from '../../dsp/deEsserPlot';
import { readDspDeEsserReport } from '../../dsp/deEsserTelemetry';
import { createSteadyReading } from '../../dsp/steadyReading';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The De-esser's readings for a device: what `DspDeEsserGraph.tsx` reads, with
 * its falls and its quarter-second figures, and the last four seconds in
 * columns of forty-three milliseconds.
 *
 * Not `columns.ts`: a column nothing was measured in is not a zero, which
 * would read as a stage choosing to cut nothing, and what stood out, whose it
 * was and where it was belong to one moment, the column's loudest.
 */

/** One column per analysis window, as the graph's strip. */
const COLUMN_MS = 43;
const COLUMNS = 94;
/** A late frame spans a few columns; more than these is a page out of sight. */
const LATE_COLUMNS = 6;
/** Where the tells call a sound a voice: the graph's own line. */
const VOICE_CONFIDENCE = 0.5;
/** How long a cymbal let through goes on being said, fading. */
const SPARED_MS = 1_500;
/** How long the place of the last S stays up after it. */
const S_STAYS_MS = 1_000;

type TRunning = Pick<IDeEsserSettings, 'enabled' | 'isolate'>;

/** What one column says. `over` is no number where nothing was measured. */
interface IColumn {
  over: number;
  cut: number;
  voice: number;
  hz: number;
}

const NOTHING: Readonly<IColumn> = { over: NaN, cut: 0, voice: 0, hz: 0 };

const NO_TREBLE: ITrebleNow = {
  hz: [],
  levelDb: [],
  thresholdDb: [],
  cutDb: [],
  sHz: 0,
  sAlpha: 0,
};

const createStrip = () => {
  const kept = {
    over: new Float32Array(COLUMNS).fill(NaN),
    cut: new Float32Array(COLUMNS),
    voice: new Float32Array(COLUMNS),
    hz: new Float32Array(COLUMNS),
  };
  const names = ['over', 'cut', 'voice', 'hz'] as const;
  return {
    /** Closes the columns that passed, the newest of them with this. */
    add: (column: Readonly<IColumn>, passed: number) => {
      const steps = Math.min(passed, COLUMNS);
      const between = passed > LATE_COLUMNS ? NOTHING : column;
      names.forEach((name) => {
        kept[name].copyWithin(0, steps);
        kept[name].fill(between[name], COLUMNS - steps);
        kept[name][COLUMNS - 1] = column[name];
      });
    },
    clear: () => names.forEach((name) => kept[name].fill(NOTHING[name])),
    // Copies: they cross to a worker, which must not take the history itself.
    read: () => ({
      over: kept.over.slice(),
      cuts: kept.cut.slice(),
      voice: kept.voice.slice(),
      hzs: kept.hz.slice(),
    }),
  };
};

const startDeEsserReader = (running: () => TRunning): TDeviceReader => {
  const strip = createStrip();
  const steadyCut = createSteadyReading('farthest');
  let column: IColumn = { ...NOTHING };
  /** When the newest column closed; none until the first frame of sound. */
  let closed: number | undefined;
  /** How many have closed: a sound keeps its number while it is drawn. */
  let count = 0;
  let before: number | undefined;
  let treble = NO_TREBLE;
  let heldCut = 0;
  let lastS = { hz: 0, at: 0 };
  let sparedAt = Number.NEGATIVE_INFINITY;
  let said = { cut: 0, sHz: 0 };

  // As the graph's strip, when the engine lets go: resumed later, the join
  // would be drawn as four unbroken seconds.
  const empty = () => {
    strip.clear();
    steadyCut.reset();
    column = { ...NOTHING };
    closed = undefined;
    before = undefined;
    treble = NO_TREBLE;
    heldCut = 0;
    lastS = { hz: 0, at: 0 };
    sparedAt = Number.NEGATIVE_INFINITY;
    said = { cut: 0, sHz: 0 };
  };

  return (now, isPlaying) => {
    const { enabled, isolate } = running();
    if (!isPlaying) {
      empty();
    }
    const dt =
      before === undefined
        ? 0
        : Math.min(MAX_STEP_MS, Math.max(0, now - before));
    before = isPlaying ? now : undefined;
    const report = isPlaying && enabled ? readDspDeEsserReport() : undefined;

    if (report) {
      // How far the loudest band stood over where the stage starts on it: the
      // quantity the cut is made from.
      let over = NaN;
      let hz = 0;
      report.bandLevelDb.forEach((level, band) => {
        const margin = level - (report.bandThresholdDb[band] ?? 0);
        if (Number.isNaN(over) || margin > over) {
          over = margin;
          hz = report.bandHz[band] ?? 0;
        }
      });
      if (Number.isNaN(column.over) || over > column.over) {
        column = { ...column, over, hz, voice: report.confidence };
      }
      column.cut = Math.min(column.cut, report.reductionDb);
      if (
        over > 0 &&
        report.confidence < VOICE_CONFIDENCE &&
        report.reductionDb > -0.5
      ) {
        sparedAt = now;
      }
      if (report.reductionDb < -0.05 && report.frequencyHz > 0) {
        lastS = { hz: report.frequencyHz, at: now };
      }
      treble = moveTreble(treble, report, dt);
      heldCut =
        report.reductionDb < heldCut
          ? report.reductionDb
          : heldCut +
            (report.reductionDb - heldCut) *
              toward(dt, MOTION.readoutReleaseMs);
    } else {
      heldCut -= heldCut * toward(dt, MOTION.readoutReleaseMs);
      treble = {
        ...treble,
        sAlpha: treble.sAlpha * (1 - toward(dt, MOTION.sFadeMs)),
      };
    }

    if (isPlaying) {
      closed ??= now;
      const passed = Math.floor((now - closed) / COLUMN_MS);
      if (passed > 0) {
        strip.add(report ? column : NOTHING, passed);
        closed += passed * COLUMN_MS;
        count += passed;
        column = { ...NOTHING };
      }
    }

    // Both figures change together, four times a second: written with every
    // frame, an S's place and its cut were a blur while a voice sang.
    const sHz = lastS.hz > 0 && now - lastS.at < S_STAYS_MS ? lastS.hz : 0;
    if (report) {
      const deepest = steadyCut.sample(now, heldCut);
      if (deepest !== undefined) {
        said = { cut: Math.min(0, deepest), sHz };
      }
    } else {
      steadyCut.reset();
      said = { cut: 0, sHz };
    }

    return {
      ...said,
      seen: treble.sAlpha,
      spared: isolate ? 0 : Math.max(0, 1 - (now - sparedAt) / SPARED_MS),
      ...strip.read(),
      // How far the next column has come, so that the past slides by.
      phase: closed === undefined ? 0 : Math.min(1, (now - closed) / COLUMN_MS),
      column: count,
      hz: Float32Array.from(treble.hz),
      level: Float32Array.from(treble.levelDb),
      start: Float32Array.from(treble.thresholdDb),
      bandCut: Float32Array.from(treble.cutDb),
    };
  };
};

export default startDeEsserReader;
