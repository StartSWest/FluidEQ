/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDenoiseSettings } from '../../../common/dsp/chain';
import {
  noiseProfileLevelAt,
  type INoiseProfile,
} from '../../../common/dsp/noiseProfile';
import {
  createMeterFall,
  createSteadyReading,
  type ISteadyReading,
} from '../../dsp/steadyReading';
import {
  readDspAnalyser,
  readDspDenoiseMeter,
  readDspSampleRate,
} from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';
import type { TDeviceReading } from '../devicePiece';

/**
 * The Denoise's readings for a device: what `DspDenoiseGraph.tsx` and
 * `DspDenoiseReadouts.tsx` read, at thirty-six places even in octaves, and
 * one thing the page has nowhere: what the last five seconds sounded like.
 *
 * Nothing here is the engine's own block, drawn as it came (Ivan, 2026-12-23:
 * "glichy updating, all needs to be smooth"): a bar goes by `level`, eased; a
 * trace of the past by `output`, the mean of each column; a figure by its
 * `said.` name or by a count that stands for a quarter of a second.
 */

const MIN_HZ = 20;
const MAX_HZ = 20_000;
const PLACES = 36;
const hzAt = (place: number): number =>
  MIN_HZ * (MAX_HZ / MIN_HZ) ** (place / PLACES);
/** The middle of each place, where the floor is read. */
const HZ = Array.from({ length: PLACES }, (_, at) => hzAt(at + 0.5));

/** The history of what leaves the stage: five seconds, five columns each. */
const COLUMNS = 24;
const COLUMN_MS = 200;
const SILENT_DB = -120;
/** A place goes up with the sound and comes down at this, both eased. */
const LEVEL_FALL_DB_PER_SECOND = 40;
const LEVEL_S = 0.09;
/** Every picture begins here: a rise out of silence does too. */
const FAINTEST_DB = -90;

/** The graph's own click lane: eight seconds in a hundred and twenty steps. */
const BUCKETS = 120;
const BUCKET_MS = 8000 / BUCKETS;

/** The graph's own: from the profile's density to the spectrum's scale. */
const HANN_MEAN_SQUARE = 0.375;
const BINS_UNKNOWN = 1024;

/** What `denoise_hum.cpp` leaves alone, as the graph has it. */
const HUM_PARTIAL_MIN_DB = 6;
const HUM_HIGHEST_PARTIAL_HZ = 2000;

/** How soon the picture follows a change of the reduction, or of the floor. */
const REDUCTION_S = 0.25;
const FLOOR_S = 0.35;
/** A page that was out of sight comes back to a reading let go, not frozen. */
const LONGEST_FRAME_S = 0.5;

/** The page's side of the readings: the settings, and what the scan found. */
export interface IDenoiseSource {
  denoise: IDenoiseSettings;
  isEnabled: boolean;
  /** Windows' own sound, whose floor only the engine knows. */
  isLive: boolean;
  profile: INoiseProfile | undefined;
}

/** A reading eased twice over, so that it has no corner where it turns. */
const createEase = (seconds: number) => {
  let first = NaN;
  let second = NaN;
  return {
    step: (target: number, elapsed: number): number => {
      const share = 1 - Math.exp((-2 * elapsed) / seconds);
      // The first reading has nothing to come from, and none is no level.
      first = Number.isFinite(first)
        ? first + (target - first) * share
        : target;
      second = Number.isFinite(second)
        ? second + (first - second) * share
        : first;
      return second;
    },
    reset: () => {
      first = NaN;
      second = NaN;
    },
  };
};

/** Columns that move along with the time, oldest first, each `rows` long. */
const createRoll = (
  columns: number,
  columnMs: number,
  rows: number,
  rest: number,
) => {
  const kept = new Float32Array(columns * rows).fill(rest);
  let began: number | undefined;
  return {
    kept,
    /** Where the newest column begins. */
    newest: (columns - 1) * rows,
    /** Closes every column that is over: whether it did, and how far on the new one is. */
    advance: (now: number): { isNew: boolean; step: number } => {
      const isFirst = began === undefined;
      began ??= now;
      const passed = Math.floor((now - began) / columnMs);
      if (passed > 0) {
        const steps = Math.min(passed, columns);
        kept.copyWithin(0, steps * rows);
        // A gap (the page out of sight) is silence and not the last reading.
        kept.fill(rest, (columns - steps) * rows);
        began += passed * columnMs;
      }
      return {
        isNew: isFirst || passed > 0,
        step: (now - began) / columnMs,
      };
    },
    clear: () => {
      kept.fill(rest);
      began = undefined;
    },
  };
};

/** The loudest bin of what leaves the stage at each place, now and before. */
const createOutput = () => {
  const roll = createRoll(COLUMNS, COLUMN_MS, PLACES, SILENT_DB);
  const falls = HZ.map(() => createMeterFall(LEVEL_FALL_DB_PER_SECOND));
  const eases = HZ.map(() => createEase(LEVEL_S));
  const level = new Float32Array(PLACES).fill(SILENT_DB);
  const sums = new Float32Array(PLACES);
  let counted = 0;
  let bins = new Float32Array(0);
  return {
    clear: () => {
      roll.clear();
      level.fill(SILENT_DB);
      [...falls, ...eases].forEach((each) => each.reset());
    },
    /** How many bins the spectrum has, on which the floor's scale stands. */
    count: () => bins.length || BINS_UNKNOWN,
    read: (
      now: number,
      elapsed: number,
      isHeard: boolean,
    ): { level: Float32Array; output: Float32Array; outputStep: number } => {
      const { isNew, step: outputStep } = roll.advance(now);
      if (isNew) {
        sums.fill(0);
        counted = 0;
      }
      // A stopped engine leaves its last spectrum standing.
      const analyser = isHeard ? readDspAnalyser('denoise') : undefined;
      if (analyser) {
        const count = analyser.frequencyBinCount;
        if (bins.length !== count) {
          bins = new Float32Array(count);
        }
        analyser.getFloatFrequencyData(bins);
        const binHz = readDspSampleRate() / 2 / count;
        counted += 1;
        HZ.forEach((hz, at) => {
          // In the bass a place is narrower than a bin: then the nearest one.
          const nearest = Math.round(hz / binHz);
          const first = Math.min(nearest, Math.ceil(hzAt(at) / binHz));
          const last = Math.max(nearest, Math.floor(hzAt(at + 1) / binHz));
          let loudest = FAINTEST_DB;
          for (let bin = first; bin <= Math.min(last, count - 1); bin += 1) {
            // Not `Math.max`: a bin that is no number is left out.
            loudest = bins[bin] > loudest ? bins[bin] : loudest;
          }
          level[at] = eases[at].step(falls[at].step(now, loudest), elapsed);
          sums[at] += level[at];
          roll.kept[roll.newest + at] = sums[at] / counted;
        });
      }
      return { level: level.slice(), output: roll.kept.slice(), outputStep };
    },
  };
};

/** A figure that keeps what it said until its next quarter is over. */
const createFigure = (kind: Parameters<typeof createSteadyReading>[0]) => {
  const reading: ISteadyReading = createSteadyReading(kind);
  let said = NaN;
  return {
    say: (now: number, value: number): number => {
      said = Number.isFinite(value)
        ? (reading.sample(now, value) ?? said)
        : NaN;
      return said;
    },
    reset: () => {
      reading.reset();
      said = NaN;
    },
  };
};

/** The clicks repaired, counted into the lane's steps, and all of them as a figure. */
const createRepairs = () => {
  const roll = createRoll(BUCKETS, BUCKET_MS, 1, 0);
  const said = createFigure('peak');
  // Not known until it is read once: the count so far is no news of this page.
  let counted: number | undefined;
  return {
    reset: said.reset,
    read: (
      now: number,
      total: number,
      isCounted: boolean,
    ): Record<string, TDeviceReading> => {
      const { step: repairsStep } = roll.advance(now);
      // The engine's counter only rises; a fall means a new stream, and the
      // difference across that is not a number of repairs.
      const repaired = Math.max(0, total - (counted ?? total));
      counted = total;
      if (isCounted) {
        roll.kept[roll.newest] += repaired;
      }
      return {
        repairs: roll.kept.slice(),
        repairsStep,
        'said.repairs': said.say(
          now,
          roll.kept.reduce((sum, clicks) => sum + clicks, 0),
        ),
      };
    },
  };
};

/** Each place of a curve on its way to what it was last told. */
const createCurve = () => {
  const eases = HZ.map(() => createEase(FLOOR_S));
  return {
    step: (curve: Float32Array, elapsed: number): Float32Array =>
      curve.map((db, at) => eases[at].step(db, elapsed)),
    reset: () => eases.forEach((ease) => ease.reset()),
  };
};

/** The noise floor at each place, and what the hiss leaves of it. */
const readFloor = (
  { denoise, isEnabled, isLive, profile }: IDenoiseSource,
  binCount: number,
): { floor: Float32Array; after: Float32Array } => {
  const meter = readDspDenoiseMeter();
  const isAdaptive = isLive || denoise.profileSource === 'adaptive';
  const bands =
    isAdaptive && isEnabled && meter.floorBandsDb.length > 0
      ? meter.floorBandsDb
      : (profile?.bandsDb ?? []);
  if (bands.length === 0) {
    const silent = new Float32Array(PLACES).fill(SILENT_DB);
    return { floor: silent, after: silent.slice() };
  }
  const widthDb =
    10 *
    Math.log10(((readDspSampleRate() / 2) * HANN_MEAN_SQUARE) / (binCount * 2));
  const floor = Float32Array.from(
    HZ,
    (hz) => noiseProfileLevelAt(bands, hz) + widthDb,
  );
  const taken = meter.hissReductionBandsDb;
  return {
    floor,
    after:
      isEnabled && denoise.hiss.enabled && taken.length === bands.length
        ? floor.map((db, at) => db + noiseProfileLevelAt(taken, HZ[at]))
        : floor.slice(),
  };
};

/** Each partial of the hum: its frequency, how far it stands out, its cut. */
const readHum = ({
  denoise: { hum },
  isEnabled,
  profile,
}: IDenoiseSource): Float32Array => {
  const cutOf = (hz: number, excessDb: number, at: number): number =>
    isEnabled &&
    hum.enabled &&
    at < Math.round(hum.harmonics) &&
    hz <= HUM_HIGHEST_PARTIAL_HZ &&
    excessDb >= HUM_PARTIAL_MIN_DB
      ? Math.min(hum.depthDb, excessDb)
      : 0;
  return Float32Array.from(
    (profile?.humPartials ?? []).flatMap(({ hz, excessDb }, at) => [
      hz,
      excessDb,
      cutOf(hz, excessDb, at),
    ]),
  );
};

const startDenoiseReader = (
  readSource: () => IDenoiseSource,
): TDeviceReader => {
  const output = createOutput();
  const repairs = createRepairs();
  const reduction = createFigure('mean');
  const liveFloor = createFigure('mean');
  // The two counts only ever rise: a quarter's highest is its latest.
  const repaired = createFigure('peak');
  const dropouts = createFigure('peak');
  const shown = createEase(REDUCTION_S);
  const floorNow = createCurve();
  const afterNow = createCurve();
  let before = 0;
  return (now, isPlaying) => {
    const source = readSource();
    const { denoise, isEnabled, isLive, profile } = source;
    const meter = readDspDenoiseMeter();
    const isHeard = isPlaying && isEnabled;
    if (!isHeard) {
      output.clear();
      // At rest a device is drawn once and not frame after frame: what is set
      // or measured then stands at its value at once.
      [
        repairs,
        reduction,
        liveFloor,
        repaired,
        dropouts,
        shown,
        floorNow,
        afterNow,
      ].forEach((each) => each.reset());
    }
    const seconds =
      before > 0 ? Math.min(LONGEST_FRAME_S, (now - before) / 1000) : 0;
    before = now;
    const reductionDb = shown.step(meter.reductionDb, seconds);
    const { floor, after } = readFloor(source, output.count());
    const floorDb =
      isEnabled && meter.noiseFloorDb > SILENT_DB ? meter.noiseFloorDb : NaN;
    return {
      ...output.read(now, seconds, isHeard),
      ...repairs.read(
        now,
        meter.clicksRepaired,
        isEnabled && denoise.click.enabled,
      ),
      floor: floorNow.step(floor, seconds),
      after: afterNow.step(after, seconds),
      hum: readHum(source),
      reduction: isEnabled ? reductionDb : NaN,
      'said.reduction': reduction.say(now, isEnabled ? meter.reductionDb : NaN),
      repaired: repaired.say(now, isEnabled ? meter.clicksRepaired : NaN),
      dropouts: dropouts.say(now, isEnabled ? meter.voiceUnderruns : NaN),
      measuredFloor: isLive
        ? liveFloor.say(now, floorDb)
        : (profile?.floorDbfs ?? NaN),
      measuredHum: profile?.humHz ?? NaN,
      measuredClicks: profile?.clicksPerMinute ?? NaN,
    };
  };
};

export default startDenoiseReader;
