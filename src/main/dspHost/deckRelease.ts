/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The host letting go of a file so a tag write can replace it, and taking
 * it back afterwards.
 *
 * The host's decoders open a song without FILE_SHARE_DELETE, so Windows
 * refuses the rename that puts a tagged copy in place for as long as a deck
 * holds the song. Two decks can: the free one, holding the next track
 * readied for a gapless start, and the one being heard.
 *
 * The free deck is emptied and readied again afterwards. The deck being
 * heard used to be left alone, and the write of the song playing waited for
 * it to end; Ivan wanted it written at once, "even if we need to stop it for
 * a sec" (2026-12-05). So it steps aside: paused where it is, emptied,
 * written, loaded again at the same second and played on if it was playing.
 *
 * The window is not told. Its player drives the host through the mirror and
 * reads the host's clock from telemetry, so for the length of the write the
 * telemetry it is sent says the deck is still there, paused at its second
 * (`windowTelemetry`); and an order the window gives meanwhile is kept for
 * the deck coming back (`intercept`) — a pause stays paused, a seek lands
 * where it was asked. An order that changes what plays (another track, a
 * fade, the deck emptied) is the window moving on: it goes through, and the
 * deck is not brought back over it.
 *
 * A write that also renames the song brings it back from its new name
 * (`TPutBack`), and only then is the window told of the rename: its player
 * follows the song to the new name at the same second, and never starts it
 * over (`renamedFrom` in `nativeMirrorTypes.ts`).
 */
import path from 'path';
import log from 'electron-log';
import { DECK_EMPTY, DECK_READY } from '../../common/dsp/deckState';
import type { DspHostSupervisor } from './supervisor';
import type { IHostTelemetry } from './wire';

type TDeck = 0 | 1;

interface ISpare {
  path: string;
  seconds: number;
}

/**
 * What main last told the host its two decks hold, as it passes the window's
 * orders on: the deck being heard, the file on each, and the next track
 * named for the free deck.
 */
export interface IDeckBook {
  heard: TDeck;
  paths: [string | undefined, string | undefined];
  spare: ISpare | undefined;
}

/** The deck being heard while it is out of the host for a write. */
interface IAside {
  deck: TDeck;
  path: string;
  seconds: number;
  durationSeconds: number;
  /** Whether it plays on when it is back: the window's last word on it. */
  playing: boolean;
  /** The window changed what plays meanwhile: it is not brought back. */
  moved: boolean;
}

/** The orders that leave the song where it is, and are kept for it. */
const KEPT_VERBS: ReadonlySet<string> = new Set(['play', 'pause', 'seek']);

/**
 * The orders that change what plays: the window moving on. Each names a
 * deck: selecting or fading to the other one moves on, and so does emptying
 * the one aside; selecting the one aside, or emptying the other, does not.
 */
const MOVING_VERBS: ReadonlySet<string> = new Set(['select', 'crossfade']);

export const sameFile = (a: string, b: string): boolean => {
  const left = path.resolve(a);
  const right = path.resolve(b);
  return process.platform === 'win32'
    ? left.toLowerCase() === right.toLowerCase()
    : left === right;
};

/**
 * Takes back what a release let go of. `movedTo` is where the file is now
 * when the write renamed it: the song being heard is loaded from there, and
 * the next track is left for the window to name again under its new name.
 */
export type TPutBack = (movedTo?: string) => Promise<void>;

export interface IDeckRelease {
  readonly decks: IDeckBook;
  /** Every telemetry frame, as it arrives; answers the frame the window is
   * sent. */
  windowTelemetry: (frame: IHostTelemetry) => IHostTelemetry;
  /**
   * A transport order from the window while the song it names is aside:
   * `true`/`false` is the answer to give it without sending it on,
   * `undefined` sends it on.
   */
  intercept: (
    verb: string,
    deck: number,
    value: unknown,
  ) => boolean | undefined;
  /** A file loaded onto a deck by the window: the window moving on. */
  noteLoad: () => void;
  /**
   * Lets go of `filePath` wherever the host holds it, and answers what
   * takes it back.
   */
  release: (
    host: DspHostSupervisor,
    filePath: string,
    isPlaying: boolean,
  ) => Promise<TPutBack>;
}

export const createDeckRelease = (
  /** The host now; a restart while a song is aside makes another. */
  currentHost: () => DspHostSupervisor | undefined,
): IDeckRelease => {
  const decks: IDeckBook = {
    heard: 0,
    paths: [undefined, undefined],
    spare: undefined,
  };
  let lastFrame: IHostTelemetry | undefined;
  let aside: IAside | undefined;

  const windowTelemetry = (frame: IHostTelemetry): IHostTelemetry => {
    lastFrame = frame;
    if (aside === undefined || aside.moved) {
      return frame;
    }
    return {
      ...frame,
      activeDeck: aside.deck,
      deckState: DECK_READY,
      deckPositionSeconds: aside.seconds,
      deckDurationSeconds: aside.durationSeconds,
    };
  };

  const intercept = (
    verb: string,
    deck: number,
    value: unknown,
  ): boolean | undefined => {
    if (aside === undefined || aside.moved) {
      return undefined;
    }
    if (
      (MOVING_VERBS.has(verb) && deck !== aside.deck) ||
      (verb === 'unload' && deck === aside.deck)
    ) {
      aside.moved = true;
      return undefined;
    }
    if (!KEPT_VERBS.has(verb)) {
      return undefined;
    }
    if (verb === 'play' || verb === 'pause') {
      aside.playing = verb === 'play';
      return true;
    }
    // A seek of the deck that is aside lands when it is back; one of the
    // other deck is the window cueing the next track there.
    if (deck !== aside.deck) {
      return undefined;
    }
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return false;
    }
    aside.seconds = Math.max(0, value);
    return true;
  };

  const noteLoad = () => {
    if (aside !== undefined) {
      aside.moved = true;
    }
  };

  const nothing: TPutBack = async () => undefined;

  /** The free deck's file, or the next track named for it, let go. */
  const releaseFree = async (
    host: DspHostSupervisor,
    filePath: string,
  ): Promise<TPutBack> => {
    const free: TDeck = decks.heard === 0 ? 1 : 0;
    const spare =
      decks.spare && sameFile(decks.spare.path, filePath)
        ? decks.spare
        : undefined;
    const onFree = decks.paths[free];
    if (spare === undefined && !(onFree && sameFile(onFree, filePath))) {
      return nothing;
    }
    await host.unloadDeck(free).catch(() => false);
    decks.paths[free] = undefined;
    decks.spare = undefined;
    return async (movedTo) => {
      // Readied again only if nothing newer was named meanwhile, and only
      // under the name it was named by: renamed, it is the window's to name
      // again, as it does once it hears of the new name.
      if (
        spare === undefined ||
        (movedTo !== undefined && !sameFile(movedTo, spare.path)) ||
        decks.spare !== undefined ||
        currentHost() !== host ||
        host.getState() !== 'ready'
      ) {
        return;
      }
      decks.spare = spare;
      await host
        .loadDeckFor('spare', spare.path, spare.seconds)
        .catch(() => undefined);
    };
  };

  /** The deck being heard: paused, emptied, and brought back. */
  const stepAside = async (
    host: DspHostSupervisor,
    filePath: string,
    isPlaying: boolean,
  ): Promise<TPutBack> => {
    const deck = decks.heard;
    const frame = lastFrame;
    // Without the host's own word on where the song is, it is not taken
    // away: the write then finds the file held and asks, as before.
    if (
      frame === undefined ||
      frame.activeDeck !== deck ||
      frame.deckState === DECK_EMPTY
    ) {
      return nothing;
    }
    const { spare } = decks;
    const away: IAside = {
      deck,
      path: filePath,
      seconds: frame.deckPositionSeconds,
      durationSeconds: frame.deckDurationSeconds,
      playing: isPlaying,
      moved: false,
    };
    // Set before the first command, so a telemetry frame between the pause
    // and the unload already shows the song where it stays.
    aside = away;
    if (isPlaying) {
      await host.setPlaying(false).catch(() => false);
    }
    await host.unloadDeck(deck).catch(() => false);
    decks.paths[deck] = undefined;
    // Emptying a deck drops the host's wish to ready the next track too.
    decks.spare = undefined;
    return async (movedTo) => {
      try {
        if (
          away.moved ||
          currentHost() !== host ||
          host.getState() !== 'ready'
        ) {
          return;
        }
        // Renamed, the song is loaded from its new name; the window, told
        // of it afterwards, cuts to that same file at the same second.
        const songPath = movedTo ?? away.path;
        const loaded = await host
          .loadDeck(away.deck, songPath)
          .catch(() => false);
        if (!loaded) {
          // The window's player still names this song and the host has
          // nothing: the one line a report about a silent player needs.
          log.error('dsp host: a song written while playing did not reload', {
            path: songPath,
          });
          return;
        }
        decks.paths[away.deck] = songPath;
        if (away.seconds > 0) {
          await host.seekDeck(away.deck, away.seconds).catch(() => false);
        }
        if (spare !== undefined && decks.spare === undefined) {
          decks.spare = spare;
          await host
            .loadDeckFor('spare', spare.path, spare.seconds)
            .catch(() => undefined);
        }
        if (away.playing) {
          await host.setPlaying(true).catch(() => false);
        }
      } finally {
        if (aside === away) {
          aside = undefined;
        }
      }
    };
  };

  const release = async (
    host: DspHostSupervisor,
    filePath: string,
    isPlaying: boolean,
  ): Promise<TPutBack> => {
    if (host.getState() !== 'ready' || aside !== undefined) {
      return nothing;
    }
    const heardPath = decks.paths[decks.heard];
    const putBackHeard =
      heardPath !== undefined && sameFile(heardPath, filePath)
        ? await stepAside(host, filePath, isPlaying)
        : nothing;
    const putBackFree = await releaseFree(host, filePath);
    return async (movedTo) => {
      await putBackHeard(movedTo);
      await putBackFree(movedTo);
    };
  };

  return { decks, windowTelemetry, intercept, noteLoad, release };
};
