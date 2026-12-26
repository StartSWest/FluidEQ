/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IChannelLevel } from '../../common/channelLevels';

/**
 * The channels a meter shows in place of left and right, wherever it is drawn
 * from: on the page (`shownChannels.ts`), or by a drawing's own thread while
 * the page is held (`channelLine.ts`).
 */
export interface IShownChannels {
  source: 'song' | 'output';
  /** FL, FR, C, LFE, SL, SR, RL, RR: those there are, front to back. */
  names: readonly string[];
  /** The levels since the last time it was asked; none where none are new. */
  read: () => readonly IChannelLevel[] | undefined;
  /** What is heard is something else: `createChannelReader` says when. */
  leave: () => void;
}

/**
 * A reading stands for this much of what is drawn: the player's come forty a
 * second and the engine's a hundred. After it the sound has stopped coming.
 */
const READING_MS = 120;
const NOTHING: readonly IChannelLevel[] = [];
/**
 * So much sound with none of it in these channels is something else playing.
 * Less can be their own end: the output's level falls behind theirs.
 */
const OTHERS_MS = 1000;

export interface IChannelReader {
  /** The channels at this frame: the last reading, for as long as it stands. */
  read: (elapsedMs: number) => readonly IChannelLevel[];
  /** What the frame showed: anything of theirs, and anything of the output's. */
  drawn: (isMoving: boolean, isHeard: boolean, elapsedMs: number) => void;
}

/** For one drawing of them. */
export const createChannelReader = (shown: IShownChannels): IChannelReader => {
  let levels = NOTHING;
  let age = 0;
  let others = 0;
  return {
    read: (elapsedMs) => {
      const next = shown.read();
      age = next ? 0 : age + elapsedMs;
      if (next) {
        levels = next;
      } else if (age > READING_MS) {
        levels = NOTHING;
      }
      return levels;
    },
    drawn: (isMoving, isHeard, elapsedMs) => {
      others = isHeard && !isMoving ? others + elapsedMs : 0;
      if (others > OTHERS_MS) {
        others = 0;
        shown.leave();
      }
    },
  };
};
