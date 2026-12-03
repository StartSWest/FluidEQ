/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useSyncExternalStore } from 'react';
import type { IDspSettings } from '../../../common/dsp/chain';
import { gamingProfileOf, type IGameProfile } from '../../../common/games';
import { yoursGamingProfileId } from '../../../common/gaming';
import {
  keepTriedGamingCode,
  stopTryingGamingCode,
  tryGamingCode,
} from '../../utils/gamingShareApi';
import { updateGameProfile } from '../gameProfiles';
import gameSeedFor from '../gameSeed';
import { refreshGameSoundState } from '../gameSoundStore';
import { putGameSoundOn, putMusicSoundBack } from '../useGameSound';
import { sayGameCopyChanged, sayGamingProfilesChanged } from '../useGamingData';
import type { IGamingPeopleProfile } from './gamingPeople';

/**
 * A Community profile tried on a game (Ivan accepted the call on
 * 2026-12-03): picking one TRIES it — it plays in the game's copy at once —
 * and nothing is kept until Use. Stop trying puts the game's sound back as
 * it was, tuned or not (main keeps it aside, `gameTrials.ts`).
 *
 * One trial at a time, for the window's life: the bar at the top of the
 * Gaming Lab reads it. A game whose sound was not on when the trial began
 * has its sound put on to be heard, and taken off again by Stop trying.
 */

export interface IGamingTrial {
  gameId: string;
  gameName: string;
  shared: IGamingPeopleProfile;
  /** The game's sound was on before: Stop trying leaves it on. */
  wasLoaded: boolean;
}

let trial: IGamingTrial | undefined;
const listeners = new Set<() => void>();

const publish = (next: IGamingTrial | undefined) => {
  trial = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useGamingTrial = (): IGamingTrial | undefined =>
  useSyncExternalStore(subscribe, () => trial);

export const readGamingTrial = (): IGamingTrial | undefined => trial;

/** The game's sound back as it was; off again if it was off before. */
export const stopTrying = async (): Promise<void> => {
  const held = trial;
  if (!held) {
    return;
  }
  publish(undefined);
  await stopTryingGamingCode(held.gameId);
  if (!held.wasLoaded) {
    await putMusicSoundBack();
  } else {
    await refreshGameSoundState();
  }
  sayGameCopyChanged();
};

/**
 * `shared` playing in `game`'s copy. A trial on another game is stopped
 * first, so the bar only ever speaks for one; a second profile tried on the
 * same game replaces the first, and Stop still returns to the sound from
 * before either.
 */
export const tryOnGame = async (
  game: IGameProfile,
  shared: IGamingPeopleProfile,
  rack: IDspSettings,
  isLoaded: boolean,
): Promise<void> => {
  if (trial && trial.gameId !== game.id) {
    await stopTrying();
  }
  const seed = gameSeedFor(gamingProfileOf(game), rack);
  if (!seed) {
    throw new Error(`No Gaming profile to start ${game.name} from.`);
  }
  const wasLoaded = trial?.gameId === game.id ? trial.wasLoaded : isLoaded;
  await tryGamingCode(game.id, seed, shared.code, {
    post: shared.post,
    author: shared.author,
  });
  publish({ gameId: game.id, gameName: game.name, shared, wasLoaded });
  if (!isLoaded) {
    await putGameSoundOn(game, rack);
  }
  sayGameCopyChanged();
};

/** The trial kept: the game plays it from now on, as a profile of its own. */
export const keepTrial = async (): Promise<void> => {
  const held = trial;
  if (!held) {
    return;
  }
  const saved = await keepTriedGamingCode(held.gameId);
  publish(undefined);
  updateGameProfile(held.gameId, { profileId: yoursGamingProfileId(saved.id) });
  sayGamingProfilesChanged();
  sayGameCopyChanged();
};

/**
 * The trial on `gameId` forgotten here, for a game whose copy is about to be
 * made again from another profile: main drops the trial's backup with that
 * reset (`trials.drop`), so there is nothing left to stop.
 */
export const forgetTrialFor = (gameId: string): void => {
  if (trial?.gameId === gameId) {
    publish(undefined);
  }
};

/** Forgotten without asking main, for tests. */
export const resetGamingTrial = (): void => publish(undefined);
