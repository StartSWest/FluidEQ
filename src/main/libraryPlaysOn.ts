/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  parseLibraryPlaysOn,
  type ILibraryPlaysOn,
} from '../common/libraryPlaysOn';
import { DECK_READY } from '../common/dsp/deckState';

/**
 * Main's half of a Library song that plays on with the window's page let go
 * (`common/libraryPlaysOn.ts`): whether the host stays as the page goes, and
 * when the page is wanted back.
 *
 * WHATEVER HAPPENS TO THE SONG WAKES THE PAGE, not only its end: the output
 * opened anew, which leaves every deck empty and only the page knows what was
 * on them; the host gone; the song stopped from anywhere else. Woken for
 * nothing costs a second of work; asleep through one of those is music that
 * stops and does not come back until somebody opens the window.
 */

/** What is read of a frame of the host's. */
export interface IHostFrame {
  deckState: number;
  deckPositionSeconds: number;
  deviceGeneration: number;
}

export interface ILibraryPlaysOnDeps {
  /** Whether the host is playing, by the last command it took. */
  isHostPlaying: () => boolean;
  /** The file on the deck being heard, as main gave it to the host. */
  heardPath: () => string | undefined;
  isAsleep: () => boolean;
  wake: () => void;
  log: (message: string) => void;
}

export interface ILibraryPlaysOnKeeper {
  /** The page's word (`LIBRARY_PLAYS_ON_CHANNEL`). */
  pageSaid: (raw: unknown) => void;
  /** Whether the host stays while the page goes. */
  goesOn: () => boolean;
  /** Every frame of the host's, whoever else reads it. */
  heardFrame: (frame: IHostFrame) => void;
  /** The host is not there to play any more, or was paused by somebody. */
  stopped: (why: string) => void;
}

const createLibraryPlaysOn = ({
  isHostPlaying,
  heardPath,
  isAsleep,
  wake,
  log,
}: ILibraryPlaysOnDeps): ILibraryPlaysOnKeeper => {
  let plan: ILibraryPlaysOn | undefined;
  /** The opening of the output the plan was made on. */
  let generation: number | undefined;
  /** Said once for each sleep: frames go on coming while the page wakes. */
  let isWoken = false;

  const haveItBack = (why: string) => {
    if (isWoken) {
      return;
    }
    isWoken = true;
    log(`The window's page is wanted back for the Library: ${why}.`);
    wake();
  };

  return {
    pageSaid: (raw) => {
      plan = parseLibraryPlaysOn(raw);
      generation = undefined;
      isWoken = false;
    },
    goesOn: () =>
      plan !== undefined && isHostPlaying() && heardPath() === plan.path,
    heardFrame: (frame) => {
      if (!plan) {
        return;
      }
      generation ??= frame.deviceGeneration;
      if (!isAsleep()) {
        return;
      }
      if (frame.deviceGeneration !== generation) {
        haveItBack('its output was opened anew');
      } else if (frame.deckState !== DECK_READY) {
        haveItBack('its song has ended');
      } else if (frame.deckPositionSeconds >= plan.wakeAtSeconds) {
        haveItBack('its song is about to end');
      }
    },
    stopped: (why) => {
      if (plan && isAsleep()) {
        haveItBack(why);
      }
    },
  };
};

export default createLibraryPlaysOn;
