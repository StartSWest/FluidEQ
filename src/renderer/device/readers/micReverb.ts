/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { MutableRefObject } from 'react';
import { createMeterFall } from '../../dsp/steadyReading';
import type { IMicLevel } from '../../mic/useMicLevels';
import type { TDeviceReader } from '../deviceDesk';

/**
 * The Mic's Reverb's readings for a device, 0 at -48 dBFS and 1 at full scale:
 *
 * - `voice` is what reaches the rack, up at once and down evenly, so that a
 *   lamp breathes with the words and never flickers with them;
 * - `tail` is what that voice leaves behind it, down 60 dB over the Decay
 *   that is set. The engine has no reading of the tail alone, and its output
 *   holds the voice too: this is the dial's own consequence, as the page's
 *   picture of the tail is.
 */

const FLOOR_DB = -48;
const VOICE_FALL_DB_PER_SECOND = 26;
/** What a reverb's decay time is measured over. */
const DECAY_DB = 60;
/** A frame that took longer is a window that was away, not a slow one. */
const LONGEST_FRAME_MS = 100;

const shareOf = (db: number): number =>
  Math.min(1, Math.max(0, 1 - db / FLOOR_DB));

/**
 * @param latest The engine's newest reading on the mic (`useMicLevels`).
 * @param decayNow The Decay that is set, in seconds.
 */
const startMicReverbReader = (
  latest: MutableRefObject<IMicLevel | undefined>,
  decayNow: () => number,
): TDeviceReader => {
  const fall = createMeterFall(VOICE_FALL_DB_PER_SECOND);
  let tailDb = Number.NEGATIVE_INFINITY;
  let before: number | undefined;
  return (now, isPlaying) => {
    const elapsed =
      before === undefined ? 0 : Math.min(LONGEST_FRAME_MS, now - before);
    before = now;
    const peak = isPlaying ? (latest.current?.input ?? 0) : 0;
    const voiceDb = fall.step(now, 20 * Math.log10(Math.max(peak, 1e-6)));
    tailDb = Math.max(
      voiceDb,
      tailDb - (DECAY_DB * elapsed) / 1000 / decayNow(),
    );
    return { voice: shareOf(voiceDb), tail: shareOf(tailDb) };
  };
};

export default startMicReverbReader;
