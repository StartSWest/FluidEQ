/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import log from 'electron-log';
import type { IGamingPeopleSource } from '../common/gaming';
import type { IPresetV2 } from '../common/profileTypes';
import {
  deletePreset,
  doesPresetExist,
  fetchPreset,
  savePreset,
} from './flush';
import { gameCopyName, gameOriginName } from './gameSound';

/**
 * A Community profile tried on a game before it is kept (Ivan accepted the
 * call on 2026-12-03: picking one TRIES it first; Use keeps it, as Community
 * presets work).
 *
 * Trying puts the shared sound in the game's copy, so everything that plays
 * or edits a game's sound works on it unchanged; the copy as it was — tuned
 * or not — and its origin wait beside it under `-trial`, hidden by the same
 * prefix. Stop trying puts both back; Use keeps the copy and drops them. A
 * second profile tried in a row replaces the first and keeps the same
 * backup, so stopping always returns to the sound from before any trial.
 *
 * The trial itself is held in memory: FluidEQ closed mid-trial forgets it,
 * and the next time that game's sound is asked for, the backup still on
 * disk is put back (`recover`) — a trial nobody can stop any more must not
 * become the game's sound by default.
 */

/** What is being tried, and enough to keep it. */
export interface IGameTrial {
  /** The output's folder the copy and its backup live in. */
  dir: string;
  name: string;
  /** The games it was made for, the first saved as where it came from. */
  madeFor: string[];
  people?: IGamingPeopleSource;
  /** The shared profile as it plays, kept whole by Use. */
  sound: IPresetV2;
}

const backupOf = (presetName: string): string => `${presetName}-trial`;

export const createGameTrials = () => {
  const trials = new Map<string, IGameTrial>();

  const names = (gameId: string) => {
    const copy = gameCopyName(gameId);
    const origin = gameOriginName(gameId);
    return {
      copy,
      origin,
      copyBackup: backupOf(copy),
      originBackup: backupOf(origin),
    };
  };

  const removeBackups = async (gameId: string, dir: string): Promise<void> => {
    const { copyBackup, originBackup } = names(gameId);
    await Promise.all(
      [copyBackup, originBackup]
        .filter((name) => doesPresetExist(name, dir))
        .map((name) => deletePreset(name, dir)),
    );
  };

  /** The backup put back where it was taken from, and the trial forgotten. */
  const putBack = async (gameId: string, dir: string): Promise<boolean> => {
    const { copy, origin, copyBackup, originBackup } = names(gameId);
    trials.delete(gameId);
    if (!doesPresetExist(copyBackup, dir)) {
      return false;
    }
    const copySound = fetchPreset(copyBackup, dir);
    const originSound = doesPresetExist(originBackup, dir)
      ? fetchPreset(originBackup, dir)
      : copySound;
    await Promise.all([
      savePreset(copy, copySound, dir, 'game-trial-back'),
      savePreset(origin, originSound, dir, 'game-trial-back'),
    ]);
    await removeBackups(gameId, dir);
    return true;
  };

  return {
    current: (gameId: string): IGameTrial | undefined => trials.get(gameId),

    /**
     * `trial` goes into the game's copy; the copy as it sounds now
     * (`liveCopy`) is backed up first unless a trial already holds the
     * backup. The caller makes sure the copy exists before.
     */
    begin: async (
      gameId: string,
      liveCopy: IPresetV2,
      trial: IGameTrial,
    ): Promise<void> => {
      const { dir } = trial;
      const { copy, origin, copyBackup, originBackup } = names(gameId);
      const held = trials.get(gameId);
      if (held && held.dir !== dir) {
        // Tried on another output first: that output's copy goes back.
        await putBack(gameId, held.dir);
      }
      if (!trials.has(gameId)) {
        await Promise.all([
          savePreset(copyBackup, liveCopy, dir, 'game-trial'),
          savePreset(
            originBackup,
            doesPresetExist(origin, dir) ? fetchPreset(origin, dir) : liveCopy,
            dir,
            'game-trial',
          ),
        ]);
      }
      trials.set(gameId, trial);
      await Promise.all([
        savePreset(copy, trial.sound, dir, 'game-trial'),
        savePreset(origin, trial.sound, dir, 'game-trial'),
      ]);
    },

    /** Stop trying: the copy and its origin as they were before. */
    stop: async (gameId: string): Promise<string | undefined> => {
      const held = trials.get(gameId);
      if (!held) {
        return undefined;
      }
      await putBack(gameId, held.dir);
      return held.dir;
    },

    /** Use: the copy stays, the backup goes. */
    keep: async (gameId: string): Promise<IGameTrial | undefined> => {
      const held = trials.get(gameId);
      if (!held) {
        return undefined;
      }
      trials.delete(gameId);
      await removeBackups(gameId, held.dir);
      return held;
    },

    /** A trial nobody holds any more, put back before the copy is read. */
    recover: async (gameId: string, dir: string): Promise<void> => {
      if (trials.has(gameId)) {
        return;
      }
      try {
        if (await putBack(gameId, dir)) {
          log.info('Game sound: a trial left over was put back', gameId);
        }
      } catch (error) {
        log.error('Game sound: a trial left over could not be put back', error);
      }
    },

    /** The game is reset or gone: its trial and backup with it. */
    drop: async (gameId: string, dir: string): Promise<void> => {
      trials.delete(gameId);
      await removeBackups(gameId, dir);
    },
  };
};

export type TGameTrials = ReturnType<typeof createGameTrials>;
