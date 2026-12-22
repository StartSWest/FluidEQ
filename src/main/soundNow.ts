/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { webContents } from 'electron';
import type { IEngineHealth } from '../common/engineHealth';
import type { ISystemMediaSnapshot } from './systemMedia';

/**
 * Whether this computer is playing something, as far as FluidEQ can tell: its
 * own pages (Online Media, Karaoke), another program that says it is playing,
 * or any sound going through the FluidEQ Engine.
 *
 * Asked before an update installs itself. Quitting takes the EQ off every
 * output until the new copy is up, so with only FluidEQ's own player asked
 * about, a release landed in the middle of somebody's film: the sound jumped,
 * and came back a minute later.
 */
export interface ISoundNow {
  isPlaying(): boolean;
  onHealth(health: IEngineHealth): void;
  /** What the machine's players say; undefined when nobody watches them. */
  onMedia(snapshot: ISystemMediaSnapshot | undefined): void;
}

const isAnyPageAudible = () =>
  webContents
    .getAllWebContents()
    .some((page) => !page.isDestroyed() && page.isCurrentlyAudible());

/**
 * `onQuiet` is told when the last output Windows had running through the
 * engine is let go, and when the last player that said it was playing closes.
 * A program closes its output seconds after its last sound; a pause, or a
 * page gone quiet, is also what comes between two songs, where an update
 * would land in the middle of an album.
 *
 * FluidEQ holds outputs open in silence itself, for as long as a second
 * output or the lights are on, and an update that waited for those waited for
 * good. A second output says what it is (`split`), and the output it copies
 * counts by itself. The lights listen to the main one, so with them on
 * (`isHeldBySelf`) an open output says nothing.
 */
const createSoundNow = (
  onQuiet: () => void,
  isHeldBySelf: () => boolean = () => false,
): ISoundNow => {
  let isEngineRunning = false;
  let isOtherPlaying = false;
  return {
    isPlaying: () =>
      (isEngineRunning && !isHeldBySelf()) ||
      isOtherPlaying ||
      isAnyPageAudible(),
    onHealth: ({ outputs }) => {
      const wasRunning = isEngineRunning;
      isEngineRunning = outputs.some(
        ({ locked, split }) => locked && split === undefined,
      );
      if (wasRunning && !isEngineRunning) {
        onQuiet();
      }
    },
    onMedia: (snapshot) => {
      const wasPlaying = isOtherPlaying;
      isOtherPlaying =
        snapshot !== undefined &&
        (snapshot.isPlaying || snapshot.playing.length > 0);
      if (wasPlaying && snapshot === undefined) {
        onQuiet();
      }
    },
  };
};

export default createSoundNow;
