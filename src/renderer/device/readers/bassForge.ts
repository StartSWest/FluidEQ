/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ANALYSIS_BASS_FORGE_BANDS } from '../../../common/dsp/analysisWire';
import { createMeterFall } from '../../dsp/steadyReading';
import { readDspBassForgeBands } from '../../dsp/store';
import type { TDeviceReader } from '../deviceDesk';

/**
 * Bass Forge's readings for a device: the eight bands of the low end as they
 * came in and as they go out, what `DspBassForgeGraph.tsx` draws its two runs
 * from.
 *
 * Steady, as every meter of the page has to be (Ivan, 2026-12-23: "all needs
 * to be smooth"): a band goes up with the sound and comes down at a meter's
 * fall. No device writes either as a figure.
 */

const SILENT_DB = -120;
/** The Normalizer's bars': a kick is still seen to land and to let go. */
const FALL_DB_PER_SECOND = 26;
/**
 * The engine measures twenty-three times a second and a device draws at the
 * screen's rate, so a rise is two or three frames long: in one, a flame or a
 * piston would be seen to jump.
 */
const RISE_MS = 36;
/**
 * From how much on a band is said to have been made louder, and down to how
 * little it goes on being said, both of the last half second and not of the
 * frame. A device gives such a band another colour, and one line for both, or
 * the frame's own word, would blink it where the two runs all but touch.
 */
const MADE_FROM_DB = 0.8;
const MADE_UNTIL_DB = 0.35;
const MADE_OVER_MS = 400;
/** What was made comes and goes in this, so that saying so moves no bar. */
const MADE_SHOWN_MS = 90;

/** The share of the way to a value that this many milliseconds go. */
const shareOf = (elapsed: number, ms: number): number =>
  1 - Math.exp(-elapsed / ms);

/** One band's bar: up in `RISE_MS`, down at the meter's own fall. */
const createBar = () => {
  const fall = createMeterFall(FALL_DB_PER_SECOND);
  let shown: number | undefined;
  return {
    step: (now: number, levelDb: number, rise: number): number => {
      const held = Math.max(SILENT_DB, fall.step(now, levelDb));
      // The first measure after silence is taken as it is: sound does not
      // rise out of the floor.
      shown =
        shown === undefined || held <= shown
          ? held
          : shown + (held - shown) * rise;
      return shown;
    },
    reset: () => {
      fall.reset();
      shown = undefined;
    },
  };
};

const startBassForgeReader = (): TDeviceReader => {
  const bands = Array.from({ length: ANALYSIS_BASS_FORGE_BANDS }, () => ({
    input: createBar(),
    output: createBar(),
    /** What was made over the last half second, and how much of it shows. */
    madeDb: 0,
    isMade: false,
    shown: 0,
  }));
  let before: number | undefined;
  return (now, isPlaying) => {
    // New ones each time: they cross to a worker, which must not take ours.
    const input = new Float32Array(bands.length).fill(SILENT_DB);
    const output = new Float32Array(bands.length).fill(SILENT_DB);
    if (!isPlaying) {
      // At once: with the engine stopped the page draws this one frame more,
      // and a bar caught falling would stand there.
      bands.forEach((band) => {
        band.input.reset();
        band.output.reset();
        band.madeDb = 0;
        band.isMade = false;
        band.shown = 0;
      });
      before = undefined;
      return { input, output };
    }
    const { inputDb, outputDb } = readDspBassForgeBands();
    const elapsed = before === undefined ? 0 : Math.max(0, now - before);
    before = now;
    const rise = shareOf(elapsed, RISE_MS);
    bands.forEach((band, at) => {
      const dry = band.input.step(now, inputDb[at] ?? SILENT_DB, rise);
      const forged = band.output.step(now, outputDb[at] ?? SILENT_DB, rise);
      const made = forged - dry;
      band.madeDb += (made - band.madeDb) * shareOf(elapsed, MADE_OVER_MS);
      band.isMade = band.madeDb > (band.isMade ? MADE_UNTIL_DB : MADE_FROM_DB);
      band.shown +=
        ((band.isMade ? 1 : 0) - band.shown) * shareOf(elapsed, MADE_SHOWN_MS);
      input[at] = dry;
      output[at] = made > 0 ? dry + made * band.shown : forged;
    });
    return { input, output };
  };
};

export default startBassForgeReader;
