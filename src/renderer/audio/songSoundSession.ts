/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import log from 'electron-log/renderer';
import type { ISongIdentity } from 'common/songIdentity';
import type { IOutputEditor } from 'common/outputSettings';
import type { ISongSound } from 'common/songSound';
import {
  ISongSoundParts,
  ISongSoundState,
  TSongSoundEffect,
  TSongSoundEvent,
  getInitialSongSoundState,
  reduceSongSound,
} from 'common/songSoundRecorder';
import { dspEditAfter, endDspLoan } from '../dsp/store';
import {
  forgetSongSound,
  keepSongSound as keepSongSoundApi,
  lookupSongSound,
  returnSongSound,
  saveSongSound,
} from '../utils/songSoundApi';
import { matchedEvent, putSongSoundOn } from './songSoundPutOn';
import { followSongSound } from './songSoundWindowHold';
import { readOutputEditor } from '../utils/outputEditor';
import { readAutoEqParts, writeAutoEqParts } from './autoEqParts';
import { dismissSongSoundNotice, showSongSoundNotice } from './songSoundNotice';
import { linkedSoundFor, onLinkedSoundChange } from './linkedSongSound';
import { adoptLinkedPreset } from '../dsp/linkedPresets';
import withOwnRack from './songSoundOwnRack';
import {
  type ISongSoundLookupNames,
  type ISongSoundNow,
  songSoundNowOf,
} from './songSoundNowOf';

export type { ISongSoundNow } from './songSoundNowOf';

/**
 * Runs songSoundRecorder effects in order, bound to their original editor.
 * Module state preserves loans across tab unmounts. One queue prevents old
 * hand-backs overtaking a new song; yieldSongSound waits for that queue.
 */

const listeners = new Set<() => void>();
const emit = (): void => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

/** The listener's switches, and whether something is holding them off. */
let chosenParts: ISongSoundParts = readAutoEqParts();
let isHeld = false;
let state: ISongSoundState = getInitialSongSoundState(chosenParts);
let now: ISongSoundNow = {
  isPlaying: false,
  canSave: false,
  isChanged: false,
};
/** What the last lookup named, for the song it was about. */
let names: ISongSoundLookupNames = {};
let queue: Promise<void> = Promise.resolve();
/** Saves pressed this session (`useSongSoundSaveTick`). */
let saveTick = 0;
let stateEditor: IOutputEditor | undefined;

/** The host supplies engine choice and readback after an acknowledged edit. */
let isApo = (): boolean => false;
let refresh = (): Promise<void> => Promise.resolve();

const isCurrentEditor = (
  target: IOutputEditor | undefined,
): target is IOutputEditor => {
  const current = readOutputEditor().editor;
  return (
    !!target &&
    current?.device.id === target.device.id &&
    current.generation === target.generation &&
    state.deviceId === target.device.id &&
    stateEditor?.device.id === target.device.id &&
    stateEditor.generation === target.generation
  );
};

export const registerSongSoundHost = (host: {
  isApo: () => boolean;
  refresh: () => Promise<void>;
}): void => {
  isApo = host.isApo;
  refresh = host.refresh;
};

const enqueue = (task: () => Promise<void> | void): Promise<void> => {
  queue = queue.then(task).catch((error: unknown) => {
    // Background work with no banner to raise it to; the reducer has been
    // told how it ended, and the next song tries again.
    log.error('A song’s sound could not be put on or given back', error);
  });
  return queue;
};

/**
 * Whatever main and the rack still hold lent on this editor, put back: the
 * listener's own, exactly as the loan kept it. Run inside the queue.
 */
const returnHeldSongSound = async (target: IOutputEditor | undefined) => {
  if (!isCurrentEditor(target)) {
    return;
  }
  await returnSongSound(
    target,
    dspEditAfter({ kind: 'endLoan', restore: true }),
  );
  if (!isCurrentEditor(target)) {
    return;
  }
  endDspLoan(true);
  await refresh();
};

/** Lookups main has not answered yet. */
let lookups = 0;

const performEffects = (effects: TSongSoundEffect[]): Promise<void> => {
  // Capture when requested, before the queue waits for another sound. Reading
  // the editor inside a queued task would address an old request to a new output.
  const target = readOutputEditor().editor;
  let last: Promise<void> = queue;
  effects.forEach((effect) => {
    switch (effect.kind) {
      case 'lookup': {
        const { identity } = effect;
        const isPick = effect.isPick === true;
        if (!isCurrentEditor(target)) {
          break;
        }
        lookups += 1;
        lookupSongSound(identity)
          // The identity the lookup was asked about, never whatever plays
          // when the answer lands: the reducer turns a stale answer away by
          // it.
          .then((match) => {
            if (!isCurrentEditor(target)) {
              return undefined;
            }
            // Read as the answer lands, not when it was asked: the linked
            // computer's sound usually arrives a moment after its song.
            const linked = linkedSoundFor(identity.key);
            names = {
              ...(match.album
                ? { album: { key: identity.key, title: match.album.title } }
                : {}),
              eqs: {
                key: identity.key,
                ...(match.songEqId === undefined
                  ? {}
                  : { song: match.songEqId }),
                ...(match.album?.eqId === undefined
                  ? {}
                  : { album: match.album.eqId }),
              },
              ...(linked
                ? {
                    linked: {
                      key: identity.key,
                      note: {
                        from: linked.from,
                        kind: linked.kind,
                        ...(linked.albumTitle === undefined
                          ? {}
                          : { albumTitle: linked.albumTitle }),
                      },
                    },
                  }
                : {}),
            };
            return dispatchSongSound(
              matchedEvent(identity, match, state.live, isPick, linked),
            );
          })
          .catch(() => {
            // No answer is no memory of this song, and a hand-back held over
            // for it is settled the same way.
            if (!isCurrentEditor(target)) {
              return undefined;
            }
            return dispatchSongSound({
              kind: 'matched',
              identity,
              ...(isPick ? { isPick } : {}),
            });
          })
          .finally(() => {
            lookups -= 1;
            followSongSound(state, lookups);
          });
        break;
      }
      case 'apply': {
        const { sound, isLent } = effect;
        last = enqueue(async () => {
          if (!isCurrentEditor(target)) {
            return;
          }
          try {
            const landed = await putSongSoundOn(
              sound,
              isLent,
              target,
              { isCurrent: isCurrentEditor, isApo, refresh },
              {
                ...(effect.asOwn ? { asOwn: true } : {}),
                ...(effect.presetOnly ? { presetOnly: true } : {}),
              },
            );
            if (isCurrentEditor(target)) {
              dispatchSongSound({ kind: 'applied', asked: sound, landed });
            }
          } catch (error) {
            if (!isCurrentEditor(target)) {
              return;
            }
            dispatchSongSound({ kind: 'applied', asked: sound });
            throw error;
          }
        });
        break;
      }
      case 'keep':
        last = enqueue(async () => {
          if (!isCurrentEditor(target)) {
            return;
          }
          await keepSongSoundApi(target);
          if (isCurrentEditor(target)) {
            endDspLoan(false);
          }
        });
        break;
      case 'release':
        // Output adoption owns the new editor's rack and loan. Restoring here
        // would put the outgoing output's loan onto it, or end its own loan.
        break;
      case 'return':
        // A loan parked with this output when the window left it, its song
        // over since: main and the rack put the listener's own back.
        last = enqueue(() => returnHeldSongSound(target));
        break;
      case 'save':
        // A chain a linked computer lent is made the listener's own first,
        // under the id it plays under, or the sound saved would name a
        // chain this computer forgets (`linkedPresets.ts`).
        // A rack with no name is kept as the song's own first, so the
        // song carries its filters (`songSoundOwnRack.ts`); it is then put
        // on as the song's saved sound, which is what it now is, so the
        // rack playing names it and nothing reads as changed. Read at the
        // press, before anything else of this step has touched the rack.
        Promise.all([
          withOwnRack(effect.identity, effect.sound),
          adoptLinkedPreset(effect.sound.presetId),
        ])
          .then(([{ sound, ownsRack }]) =>
            saveSongSound(effect.identity, sound).then(() =>
              ownsRack
                ? songSoundPicked(
                    (playing) => playing.key === effect.identity.key,
                  )
                : undefined,
            ),
          )
          .catch((error: unknown) => {
            log.error('A song’s sound could not be saved', error);
          });
        break;
      case 'notice':
        showSongSoundNotice({
          identity: effect.identity,
          owner: effect.owner,
          presetId: effect.sound.presetId,
          ...(effect.albumTitle === undefined
            ? {}
            : { albumTitle: effect.albumTitle }),
          ...(effect.linked ? { linked: effect.linked } : {}),
        });
        break;
      case 'forget':
        // Main tells the window once it is forgotten (`SONG_SOUNDS_CHANGED`),
        // and the song is looked up again then: one with an album's sound
        // takes it.
        forgetSongSound(effect.identity).catch((error: unknown) => {
          // Left standing, which is the safe way to fail: claiming a song
          // forgotten while its sound still comes back would not be.
          log.error('A song’s sound could not be forgotten', error);
        });
        break;
      default: {
        const exhaustive: never = effect;
        throw new Error(
          `Unhandled songSound effect: ${JSON.stringify(exhaustive)}`,
        );
      }
    }
  });
  return last;
};

const readNow = (): ISongSoundNow => songSoundNowOf(state, isHeld, names, now);

const dispatchSongSound = (event: TSongSoundEvent): Promise<void> => {
  const [next, effects] = reduceSongSound(state, event, Date.now());
  const isNews = next !== state || effects.length > 0;
  state = next;
  now = readNow();
  // The reducer advances old timers before a switch; their hand-back cannot
  // be addressed to the editor that the switch has just opened.
  const done = performEffects(
    event.kind === 'deviceChanged'
      ? effects.filter(({ kind }) => kind !== 'apply' && kind !== 'keep')
      : effects,
  );
  followSongSound(state, lookups);
  if (isNews) {
    emit();
  }
  return done;
};

/** Feed the reducer from the host: what plays, what is heard, the clock. */
export const feedSongSound = (event: TSongSoundEvent): void => {
  if (event.kind === 'deviceChanged') {
    const current = readOutputEditor().editor;
    if (
      stateEditor &&
      current?.device.id === stateEditor.device.id &&
      current.generation !== stateEditor.generation
    ) {
      // A profile reload can replace this editor without changing its device.
      // Its old pending apply/hand-back belongs to the previous generation.
      state = {
        ...state,
        pending: undefined,
        owed: undefined,
        session: state.session && {
          ...state.session,
          handBack: undefined,
          isLoaded: true,
        },
      };
      emit();
    }
    stateEditor = current;
    dismissSongSoundNotice();
  }
  dispatchSongSound(event).catch(() => {
    // Reported where the effect failed (`enqueue`).
  });
};

// The linked computer's sound coming, changing or going while its song
// plays asks about the song again, as anything kept for it changing does:
// it usually arrives a moment after the song, once the sender has looked
// its own sound up, and its first answer has been given by then.
onLinkedSoundChange((identityKeys) => {
  const key = state.session?.identity.key;
  if (key !== undefined && identityKeys.includes(key)) {
    feedSongSound({ kind: 'reconsider' });
  }
});

/** Another picker waits for the loan to finish before applying its sound. */
export const yieldSongSound = (): Promise<void> =>
  dispatchSongSound({ kind: 'yield' });

/** The sound playing is about to be saved as a profile: it stays. */
export const keepSongSound = (): Promise<void> =>
  dispatchSongSound({ kind: 'keep' });

/**
 * Called once as the window starts: whatever main still holds lent from
 * before a reload is put back, because nothing in this window will ever hand
 * it back. Restore only this editor's rack after main acknowledges the same
 * generation; a new editor owns a different loan.
 */
let hasReturned = false;
export const returnLeftoverSongSound = (): void => {
  if (hasReturned) {
    return;
  }
  const target = readOutputEditor().editor;
  if (!target) {
    return;
  }
  hasReturned = true;
  enqueue(() => returnHeldSongSound(target)).catch(() => {
    // Reported by `enqueue`.
  });
};

/* --- the switches --- */

const feedSwitch = (): void =>
  feedSongSound({
    kind: 'switched',
    parts: isHeld ? { songs: false, albums: false } : chosenParts,
  });

/** The listener's switches, whatever is holding them off. */
export const readSongSoundParts = (): ISongSoundParts => chosenParts;

export const setSongSoundParts = (parts: ISongSoundParts): void => {
  if (
    parts.songs === chosenParts.songs &&
    parts.albums === chosenParts.albums
  ) {
    return;
  }
  chosenParts = parts;
  writeAutoEqParts(parts);
  feedSwitch();
  emit();
};

/**
 * Held off while a game's sound plays, DSP is off or a Gaming chain is on
 * (Auto EQ steps aside; the switches come back as they were).
 */
export const holdSongSound = (held: boolean): void => {
  if (held === isHeld) {
    return;
  }
  isHeld = held;
  feedSwitch();
  emit();
};

export const useSongSoundParts = (): ISongSoundParts =>
  useSyncExternalStore(subscribe, readSongSoundParts, readSongSoundParts);

export const useSongSoundHeld = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => isHeld,
    () => false,
  );

/** What the panel says now, read outside a component. */
export const readSongSoundNow = (): ISongSoundNow => now;

export const useSongSoundNow = (): ISongSoundNow =>
  useSyncExternalStore(
    subscribe,
    () => now,
    () => now,
  );

/** "Save for this song", or Save changes: what plays is the song's own. */
export const saveSongSoundNow = (): void => {
  saveTick += 1;
  feedSongSound({ kind: 'saveNow' });
  emit();
};

/** How many saves were pressed, for the button's Saved: it says so for a
 * moment after each one (`AutoEqSaveHalf`), never all the time. */
export const useSongSoundSaveTick = (): number =>
  useSyncExternalStore(
    subscribe,
    () => saveTick,
    () => saveTick,
  );

/**
 * A sound was picked here for songs or an album (`covers` says which): the
 * playing song, if the pick reaches it, plays the answer at once, over a
 * change made since it began.
 */
export const songSoundPicked = (
  covers: (identity: ISongIdentity) => boolean,
): void => {
  const { session } = state;
  if (session && covers(session.identity)) {
    feedSongSound({ kind: 'picked' });
  }
};

/** What is kept changed elsewhere: the playing song is looked up again. */
export const reconsiderSongSound = (): void =>
  feedSongSound({ kind: 'reconsider' });

/** The playing song's own sound forgotten, and taken off it. */
export const forgetPlayingSongSound = (): void =>
  feedSongSound({ kind: 'forget' });

/** Back to saved: the song's saved sound on again, the changes left. */
export const revertSongSound = (): void => feedSongSound({ kind: 'revert' });

/** Reset module ownership between isolated sessions. */
export const resetSongSoundSession = (): void => {
  chosenParts = readAutoEqParts();
  isHeld = false;
  state = getInitialSongSoundState(chosenParts);
  dismissSongSoundNotice();
  names = {};
  now = { isPlaying: false, canSave: false, isChanged: false };
  queue = Promise.resolve();
  stateEditor = undefined;
  hasReturned = false;
  isApo = () => false;
  refresh = () => Promise.resolve();
  emit();
};

/** The sound playing now, as the window holds it: the Library's "Use what's
 * playing now" keeps it. Nothing while the window has not heard one yet. */
export const readLiveSongSound = (): ISongSound | undefined => state.live;

export const useLiveSongSound = (): ISongSound | undefined =>
  useSyncExternalStore(subscribe, readLiveSongSound, readLiveSongSound);
