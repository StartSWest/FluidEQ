/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { MAX_GAIN, MIN_GAIN } from '../../common/constants';
import {
  SOUND_BAND_HZ,
  type ISoundFigures,
} from '../../common/soundChat/soundChat';
import type { ILiveFrameStore } from '../audio/liveFrameStore';
import { GRAPH_ANALYZER_RANGE_DB } from '../graph/liveGraphBand';

/**
 * What is coming out of the computer, listened to for a while: the window's
 * own capture of the output, which hears any program on either engine, read
 * as the graphs read it and added up over the seconds asked for.
 *
 * It is the output: the sound after the profile playing, not the record as
 * its file holds it. And it is the graphs' reading: a shape, each frame
 * measured against that frame's own loudest slice, anchored to the output
 * meters' level. Good for where the energy sits; no loudness, no true peak.
 * Both are said to the assistant with the figures.
 */

/** Decibels a plotted point stands for, back from the graph's own units. */
const DB_PER_PLOT = GRAPH_ANALYZER_RANGE_DB / (MAX_GAIN - MIN_GAIN);

/** With no sound for this long, nothing is playing. */
const QUIET_SECONDS = 4;
/**
 * How long a listening waits for the music to come back before it gives
 * up: counted in painted frames like everything here, while the chat's line
 * asks the member to play it again.
 */
const WAIT_SECONDS = 120;

/** Why a listening is paused: nothing sounds, or another song does. */
export type TSoundWaiting = 'silent' | 'other';
/** Music that stops early is still told, once this much of it was heard. */
const ENOUGH_SECONDS = 5;

export type TSoundHeard =
  | { ok: true; figures: ISoundFigures }
  | { ok: false; reason: 'silent' | 'cancelled' | 'changed' };

export interface ISoundListenAsk {
  frames: ILiveFrameStore;
  seconds: number;
  /** `waiting` while it is paused for the music to come back. */
  onProgress(done: number, total: number, waiting?: TSoundWaiting): void;
  isCancelled(): boolean;
  /**
   * What was to be heard is not what plays just now. The listening pauses,
   * keeps what it heard of the right song, and goes on when it is back.
   */
  isOver(): boolean;
}

/** The third-octave band a frequency falls in, or none outside them. */
const bandOf = (hz: number): number => {
  const index = Math.round(3 * Math.log2(hz / SOUND_BAND_HZ[0]));
  return index >= 0 && index < SOUND_BAND_HZ.length ? index : -1;
};

export const listenToOutput = ({
  frames,
  seconds,
  onProgress,
  isCancelled,
  isOver,
}: ISoundListenAsk): Promise<TSoundHeard> =>
  new Promise((resolve) => {
    const bands = new Float64Array(SOUND_BAND_HZ.length);
    const frame = new Float64Array(SOUND_BAND_HZ.length);
    let level = 0;
    let counted = 0;
    let heard = 0;
    let waited = 0;
    let last: number | undefined;

    // Each painted frame moves the "Listening" line in the chat, and reads
    // the capture's newest frame on the way: the wait is the screen's.
    const step = (now: number) => {
      const elapsed =
        last === undefined ? 0 : Math.min((now - last) / 1000, 0.25);
      last = now;
      if (isCancelled()) {
        resolve({ ok: false, reason: 'cancelled' });
        return;
      }
      const { graphPoints, outputLevels } = frames.read();
      const loudest = outputLevels.reduce(
        (most, channel) => Math.max(most, channel.levelDb),
        -Infinity,
      );
      // The music stopping, or another song taking its place, pauses the
      // listening instead of ending it (Ivan, 2026-12-09: "if the sound stop
      // or changed the agent needs to ask the user to play it again so it
      // continue measuring"): what was heard is kept, the chat's line asks
      // for it, and the count goes on when it is back.
      const other = isOver();
      if (!other && graphPoints.length > 0 && loudest > -70) {
        frame.fill(0);
        let total = 0;
        graphPoints.forEach((point) => {
          const band = bandOf(point.x);
          if (band >= 0 && point.y > MIN_GAIN) {
            const power = 10 ** (((point.y - MAX_GAIN) * DB_PER_PLOT) / 10);
            frame[band] += power;
            total += power;
          }
        });
        if (total > 0) {
          // Each frame counts the same, loud or quiet: its shape, not its level.
          for (let band = 0; band < bands.length; band += 1) {
            bands[band] += frame[band] / total;
          }
          level += 10 ** (loudest / 10);
          counted += 1;
          heard += elapsed;
          waited = 0;
        }
      } else {
        waited += elapsed;
      }
      const stopped = waited >= QUIET_SECONDS;
      let waiting: TSoundWaiting | undefined;
      if (other) {
        waiting = 'other';
      } else if (stopped) {
        waiting = 'silent';
      }
      onProgress(Math.min(heard, seconds), seconds, waiting);
      // Enough heard, or the music stopped with enough heard to go by.
      if (heard >= seconds || (stopped && !other && heard >= ENOUGH_SECONDS)) {
        const anchor = 10 * Math.log10(level / counted);
        resolve({
          ok: true,
          figures: {
            seconds: Math.round(heard * 10) / 10,
            spectrumDb: Array.from(bands, (share) =>
              share > 0
                ? Math.round((anchor + 10 * Math.log10(share / counted)) * 10) /
                  10
                : -120,
            ),
          },
        });
        return;
      }
      if (waited >= WAIT_SECONDS) {
        resolve({ ok: false, reason: other ? 'changed' : 'silent' });
        return;
      }
      window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  });
