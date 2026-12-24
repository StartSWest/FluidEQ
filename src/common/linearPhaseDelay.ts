/* FluidEQ — GPL-3.0-or-later */

import { engineAtLeast } from './engineHealth';

/** The bands' FIR, half its length and the convolver's partition
 * (`system-apo/src/linear_bands.cpp`, `dsp-core/src/convolver.cpp`). */
const bandFrames = (sampleRate: number): number =>
  (sampleRate > 48000 ? 65536 : 32768) / 2 - 1 + 512;

/** What the sampled curves' stage grows by when some layer is in linear phase:
 * half its kernel, 4097 taps at 48 kHz and scaled with the rate
 * (`design_graphic`, `system-apo/src/graph_stages.cpp`). Its partition it has
 * in Minimum too. */
const sampledFrames = (sampleRate: number): number =>
  // eslint-disable-next-line no-bitwise -- the engine's own rounding, to odd.
  ((Math.round((4097 * sampleRate) / 48000) | 1) - 1) / 2;

/**
 * What linear phase holds the sound back by over the same layers in Minimum,
 * for the label on the button that offers it; the live readout uses the
 * engine's own figure instead. Keep in step with the native files above.
 *
 * `hasBands`: some layer in linear phase has bands. `hasSampled`: some layer
 * plays as a sampled curve, whichever layer is the one in linear phase, because
 * all of them share one stage. Until 2026-12-23 that stage was taken to hold the
 * sound back the same in both phases, and with a sampled curve on the button
 * promised 352 ms for a delay measured at 395.
 */
export const linearPhaseAddedMs = (
  sampleRate: number,
  hasBands: boolean,
  hasSampled: boolean,
): number => {
  if (
    !Number.isFinite(sampleRate) ||
    sampleRate < 8000 ||
    sampleRate > 384000
  ) {
    throw new Error('Invalid phase preview sample rate.');
  }
  const frames =
    (hasBands ? bandFrames(sampleRate) : 0) +
    (hasSampled ? sampledFrames(sampleRate) : 0);
  return (frames * 1000) / sampleRate;
};

/**
 * The first FluidEQ Engine that builds every layer in linear phase into one
 * FIR (`native/system-apo/src/engine.rc`): from here Your EQ and the curves
 * both linear share one delay, where an older engine adds one per layer.
 */
export const ENGINE_SHARED_LINEAR_SINCE: readonly [number, number] = [1, 15];

export const engineSharesLinearDelay = (
  dllVersion: string | undefined,
): boolean => engineAtLeast(dllVersion, ENGINE_SHARED_LINEAR_SINCE);

/**
 * The first whose sampled curves wait for a partition alone in Minimum. One
 * before it held them back by the linear design's half kernel in either phase.
 */
export const ENGINE_MINIMUM_SAMPLED_SINCE: readonly [number, number] = [1, 13];

export const engineDelaysSampledByPhase = (
  dllVersion: string | undefined,
): boolean => engineAtLeast(dllVersion, ENGINE_MINIMUM_SAMPLED_SINCE);
