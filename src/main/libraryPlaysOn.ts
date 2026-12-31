/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  parseLibraryPlaysOn,
  ROOM_TO_COME_BACK_MS,
  type ILibraryFade,
  type ILibraryLeftAt,
  type ILibraryMoved,
  type ILibraryPlaysOn,
} from '../common/libraryPlaysOn';
import { stepHearing, type IHearing } from '../common/library/hearing';
import {
  hasCurrentNormalization,
  leadInToTrimMs,
} from '../common/library/normalization';
import type { ILibraryTrack } from '../common/library/types';
import type { ISourceAnalysisUpdate } from '../common/dsp/sourceAnalysis';
import { DECK_ENDED, DECK_READY } from '../common/dsp/deckState';

/**
 * Main's half of a Library that plays on with the window's page let go
 * (`common/libraryPlaysOn.ts`): whether the host stays as the page goes, the
 * change from one song to the next, and when the page is wanted back.
 *
 * FROM SONG TO SONG AS THE PAGE DOES IT (`renderer/dsp/nativeMirror.ts`,
 * `renderer/library/player/useTrackEnd.ts`, `useTrackLoader.ts`), with the
 * same orders to the same host in the same order: the next file onto the deck
 * the host chooses, faded or cut to, its level and floor told to the output
 * once the fade is over, and the one after it readied on the free deck. All
 * of it off the host's own frames, which are the only clock there is here.
 *
 * ONLY A SONG WITH NOTHING TO DECIDE FOLLOWS BY ITSELF: a file the host
 * plays, measured, with no sound of its own kept for it. Before any other the
 * page is had back, with room to come up.
 *
 * ONE NOBODY HAS MEASURED IS MEASURED HERE, while the song before it plays, by
 * the player's own program (`library/trackLevelReader.ts`), as the page does
 * for the next song while it is there. Left to the page, it was had back at
 * every change of song in a library just begun: 110 songs measured of 14,120
 * in the first real one this ran in.
 *
 * WHATEVER ELSE HAPPENS TO THE SONG WAKES THE PAGE: the output opened anew,
 * which leaves every deck empty and only the page knows what was on them; the
 * host gone; the song stopped from anywhere else; a file that will not open.
 * Woken for nothing costs a second of work; asleep through one of those is
 * music that stops and does not come back until somebody opens the window.
 *
 * UNTIL THE PAGE HAS TAKEN THE SONG OVER, THE QUEUE IS STILL MAIN'S. A page
 * takes a second or more to come up, and a song that ends in it goes into the
 * next as any other. It is the page's from the moment it asks what plays
 * (`taken`).
 */

/** What is read of a frame of the host's. */
export interface IHostFrame {
  deckState: number;
  deckPositionSeconds: number;
  deckDurationSeconds: number;
  deviceGeneration: number;
}

export interface ILibraryPlaysOnDeps {
  /** Whether the host is playing, by the last command it took. */
  isHostPlaying: () => boolean;
  /** The file on the deck being heard, as main gave it to the host. */
  heardPath: () => string | undefined;
  isAsleep: () => boolean;
  wake: () => void;
  /** The song as the Library has it now, measurements and all. */
  songOf: (trackId: string) => ILibraryTrack | undefined;
  /**
   * Measures a song and keeps it, so that `songOf` answers with it from then
   * on. False for one that could not be read, or was left half-way.
   */
  measure: (song: ILibraryTrack, signal: AbortSignal) => Promise<boolean>;
  /**
   * What only the page can do about it, in words for the log: a sound of its
   * own to put on. None for a song main can go on to.
   */
  needsPage: (song: ILibraryTrack) => string | undefined;
  /** Onto the host and heard, faded to or cut to. False: it would not open. */
  play: (
    path: string,
    startMs: number,
    fade: ILibraryFade | undefined,
  ) => Promise<boolean>;
  /** The one after it, readied on the free deck. */
  ready: (path: string, startMs: number) => Promise<void>;
  /** The song being heard, from its top again. */
  again: () => Promise<boolean>;
  /** Tells the output whose sound it is now, and answers what it was told. */
  tellSource: (song: ILibraryTrack) => void;
  source: () => ISourceAnalysisUpdate;
  /** A song was listened to (`common/library/hearing.ts`). */
  played: (trackId: string) => void;
  /** The song main carries, and its clock, at every frame with no page. */
  heard: (song: ILibraryTrack, positionMs: number, durationMs: number) => void;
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
  /**
   * A page that starts asks what plays, and has it from here on: answered
   * once a change of song under way is done, with how far the queue moved.
   */
  taken: () => Promise<ILibraryMoved | undefined>;
  /** Where it stands, for FluidEQ closing with nobody else to remember it. */
  leftAt: () => ILibraryLeftAt | undefined;
}

/** The one reason main sees to itself, while the song before it plays. */
const NOT_MEASURED = 'the next one is not measured yet';

const createLibraryPlaysOn = (
  deps: ILibraryPlaysOnDeps,
): ILibraryPlaysOnKeeper => {
  const { isAsleep, songOf, log } = deps;
  let plan: ILibraryPlaysOn | undefined;
  /** The opening of the output the plan was made on. */
  let generation: number | undefined;
  /** Said once for each sleep: frames go on coming while the page wakes. */
  let isWoken = false;
  /** Songs gone by since the page left. */
  let steps = 0;
  let positionMs = 0;
  /** The song being heard, as the Library had it when it began. */
  let heardSong: ILibraryTrack | undefined;
  /** Where its music ends, which may be before the file does. */
  let musicEndMs: number | undefined;
  let hearing: IHearing | undefined;
  /** The song after this one, asked of the Library once for each song. */
  let following:
    | { song: ILibraryTrack; why?: undefined }
    /** None main can go on to, and why: said as the page is had back. */
    | { song?: undefined; why: string }
    | undefined;
  /** The measuring of it, ended when it is no longer the song after. */
  let measuring: AbortController | undefined;
  /** The song faded to, told to the output once the fade is over. */
  let untold: { song: ILibraryTrack; atMs: number } | undefined;
  let moving: Promise<void> | undefined;
  /** The page has asked what plays: the queue is its own again. */
  let isTaken = false;

  const haveItBack = (why: string) => {
    if (isWoken) {
      return;
    }
    isWoken = true;
    log(`The window's page is wanted back for the Library: ${why}.`);
    deps.wake();
  };

  /** Once for each song: one that cannot be measured is left to the page. */
  const measureNext = (song: ILibraryTrack) => {
    const mine = new AbortController();
    measuring = mine;
    deps
      .measure(song, mine.signal)
      .then((isMeasured) => {
        if (measuring === mine) {
          // Asked of the Library again, which has it now.
          following = isMeasured
            ? undefined
            : { why: 'the next one could not be measured' };
        }
        return undefined;
      })
      .catch(() => undefined);
  };

  /** What keeps main from going on to a song by itself; nothing, if it can. */
  const whyNot = (
    id: string | undefined,
    song: ILibraryTrack | undefined,
  ): string | undefined => {
    if (id === undefined) {
      return 'it is the last of its queue';
    }
    if (!song) {
      return 'the next one is not in the Library';
    }
    if (song.kind !== 'audio' || !song.isPlayable) {
      return 'the next one is not a song the player opens';
    }
    return (
      deps.needsPage(song) ??
      (hasCurrentNormalization(song.normalization) ? undefined : NOT_MEASURED)
    );
  };

  /** The song that follows, where it does so by itself. */
  const nextSong = (now: ILibraryPlaysOn): ILibraryTrack | undefined => {
    if (!following) {
      const [id] = now.next;
      const song = id === undefined ? undefined : songOf(id);
      const why = whyNot(id, song);
      following =
        song && why === undefined
          ? { song }
          : { why: why ?? 'the next one is not in the Library' };
      if (song && why === NOT_MEASURED) {
        measureNext(song);
      }
    }
    return following.song;
  };

  const tellUntold = () => {
    if (untold) {
      deps.tellSource(untold.song);
      untold = undefined;
    }
  };

  const begin = (trackId: string) => {
    measuring?.abort();
    measuring = undefined;
    heardSong = songOf(trackId);
    musicEndMs = heardSong?.normalization?.edges?.endMs;
    following = undefined;
  };

  /** The same song from its top: repeat one, or a list with it twice running. */
  const repeat = async (now: ILibraryPlaysOn) => {
    const isOn = await deps.again();
    if (plan !== now) {
      return;
    }
    if (!isOn) {
      haveItBack('its song would not start again');
    } else if (!now.isRepeated) {
      steps += 1;
      plan = { ...now, next: now.next.slice(1) };
      begin(now.trackId);
    }
  };

  const move = async (now: ILibraryPlaysOn, song: ILibraryTrack) => {
    // A song faded out of before its own word was given is given it no more.
    untold = undefined;
    const startMs = leadInToTrimMs(song.normalization);
    const isOn = await deps.play(song.path, startMs, now.fade);
    if (plan !== now) {
      // The page spoke meanwhile, and has it.
      return;
    }
    if (!isOn) {
      haveItBack('its next song would not open');
      return;
    }
    steps += 1;
    plan = {
      ...now,
      path: song.path,
      trackId: song.id,
      next: now.next.slice(1),
    };
    positionMs = startMs;
    hearing = undefined;
    begin(song.id);
    log('The Library went on to its next song without the window’s page.');
    if (now.fade) {
      untold = { song, atMs: startMs + now.fade.durationMs };
    } else {
      deps.tellSource(song);
    }
    const after = nextSong(plan);
    if (after) {
      await deps.ready(after.path, leadInToTrimMs(after.normalization));
    }
  };

  const change = (step: Promise<void>) => {
    moving = step
      .catch(() => haveItBack('its next song could not be put on'))
      .finally(() => {
        moving = undefined;
      });
  };

  const listen = (now: ILibraryPlaysOn, durationMs: number) => {
    const heard = stepHearing(hearing, {
      trackId: now.trackId,
      positionMs,
      durationMs,
      isPlaying: deps.isHostPlaying(),
    });
    hearing = heard.hearing;
    // Counted here only with no page: with one there it counts its own.
    if (heard.isPlay && isAsleep() && !isTaken) {
      deps.played(now.trackId);
    }
  };

  const goesOn = () =>
    plan !== undefined &&
    deps.isHostPlaying() &&
    (moving !== undefined || deps.heardPath() === plan.path);

  return {
    pageSaid: (raw) => {
      plan = parseLibraryPlaysOn(raw);
      generation = undefined;
      isWoken = false;
      isTaken = false;
      steps = 0;
      untold = undefined;
      hearing = undefined;
      // The page measures its own next song.
      measuring?.abort();
      measuring = undefined;
      if (plan) {
        const { heard } = plan;
        hearing = heard && {
          trackId: plan.trackId,
          lastMs: heard.atMs,
          heardMs: heard.heardMs,
          isCounted: heard.isCounted,
        };
        positionMs = heard?.atMs ?? 0;
        begin(plan.trackId);
      }
    },
    goesOn,
    heardFrame: (frame) => {
      if (!plan || moving) {
        return;
      }
      const now = plan;
      generation ??= frame.deviceGeneration;
      const durationMs = frame.deckDurationSeconds * 1_000;
      positionMs = frame.deckPositionSeconds * 1_000;
      listen(now, durationMs);
      if (untold && positionMs >= untold.atMs) {
        tellUntold();
      }
      if (!isAsleep() || isTaken) {
        return;
      }
      if (frame.deviceGeneration !== generation) {
        haveItBack('its output was opened anew');
        return;
      }
      const hasEnded = frame.deckState === DECK_ENDED;
      if (!hasEnded && frame.deckState !== DECK_READY) {
        haveItBack('its deck is empty');
        return;
      }
      if (heardSong && goesOn()) {
        deps.heard(heardSong, positionMs, durationMs);
      }
      if (now.isRepeated) {
        if (hasEnded) {
          change(repeat(now));
        }
        return;
      }
      // Of no known length, it is followed to its end and no further.
      const endMs = Math.min(
        durationMs > 0 ? durationMs : Number.POSITIVE_INFINITY,
        musicEndMs ?? Number.POSITIVE_INFINITY,
      );
      const fadeMs = now.fade?.isEarly ? now.fade.durationMs : 0;
      const song = nextSong(now);
      if (song) {
        if (song.id === now.trackId) {
          // A song does not cross into itself: it ends, and starts again.
          if (hasEnded) {
            change(repeat(now));
          }
        } else if (hasEnded || (fadeMs > 0 && positionMs >= endMs - fadeMs)) {
          change(move(now, song));
        }
        return;
      }
      if (hasEnded) {
        haveItBack('its song has ended');
      } else if (
        positionMs >=
        (steps === 0
          ? now.wakeAtSeconds * 1_000
          : endMs - fadeMs - ROOM_TO_COME_BACK_MS)
      ) {
        haveItBack(
          `its song is about to end, and ${following?.why ?? 'nothing follows it'}`,
        );
      }
    },
    stopped: (why) => {
      if (plan && isAsleep()) {
        haveItBack(why);
      }
    },
    taken: async () => {
      await moving;
      isTaken = true;
      tellUntold();
      return plan && steps > 0
        ? {
            trackId: plan.trackId,
            steps,
            source: deps.source(),
            ...(hearing
              ? {
                  heard: {
                    heardMs: hearing.heardMs,
                    atMs: hearing.lastMs,
                    isCounted: hearing.isCounted,
                  },
                }
              : {}),
          }
        : undefined;
    },
    leftAt: () =>
      plan && isAsleep() && !isTaken
        ? { trackId: plan.trackId, steps, positionMs }
        : undefined,
  };
};

export default createLibraryPlaysOn;
