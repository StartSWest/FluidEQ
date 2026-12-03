/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A Community profile tried on a game before it is kept (Ivan accepted the
 * call on 2026-12-03: picking one TRIES it; Use keeps it), against real
 * profile files in a folder of their own: Stop trying must return the game's
 * own tuning exactly, and Use must leave no backup behind to come back later.
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { FilterTypeEnum, type IPresetV2 } from '../../../common/constants';
import { DSP_DEFAULTS } from '../../../common/dsp/chain';
import { flushPendingWrites } from '../../../main/asyncWriter';
import { doesPresetExist, fetchPreset, savePreset } from '../../../main/flush';
import { gameCopyName, gameOriginName } from '../../../main/gameSound';
import { createGameTrials, type IGameTrial } from '../../../main/gameTrials';

jest.mock('../../../main/deviceProfileSettings', () => ({
  saveDeviceProfileSettings: jest.fn(async () => undefined),
}));

const GAME = 'cs2';

const soundWith = (gain: number): IPresetV2 => ({
  preAmp: -gain,
  isAutoPreAmpOn: false,
  filters: {
    a: {
      id: 'a',
      frequency: 2400,
      gain,
      quality: 1,
      type: FilterTypeEnum.PK,
    },
  },
  dsp: { ...DSP_DEFAULTS, gameMode: true },
});

const gainOf = (name: string, dir: string): number | undefined =>
  fetchPreset(name, dir).filters.a?.gain;

describe('a profile tried on a game', () => {
  let dir: string;
  const tuned = soundWith(3);
  const origin = soundWith(1);

  const trialOf = (gain: number, name = 'Steps'): IGameTrial => ({
    dir,
    name,
    madeFor: ['Counter-Strike 2'],
    people: { post: 42, author: 'someone' },
    sound: soundWith(gain),
  });

  beforeEach(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-game-trials-'));
    // The listener tuned the game by hand: the copy is no longer its origin.
    await savePreset(gameCopyName(GAME), tuned, dir, 'test');
    await savePreset(gameOriginName(GAME), origin, dir, 'test');
  });
  afterEach(async () => {
    await flushPendingWrites();
    fs.rmSync(dir, { recursive: true, force: true });
  });

  it('plays in the game’s copy, and Stop trying puts the tuned copy back', async () => {
    const trials = createGameTrials();
    await trials.begin(GAME, tuned, trialOf(9));
    expect(gainOf(gameCopyName(GAME), dir)).toBe(9);

    expect(await trials.stop(GAME)).toBe(dir);
    expect(gainOf(gameCopyName(GAME), dir)).toBe(3);
    // The origin too, or Reset would return to the trial.
    expect(gainOf(gameOriginName(GAME), dir)).toBe(1);
    expect(doesPresetExist(`${gameCopyName(GAME)}-trial`, dir)).toBe(false);
    expect(trials.current(GAME)).toBeUndefined();
  });

  it('tried twice in a row still stops to the sound from before either', async () => {
    const trials = createGameTrials();
    await trials.begin(GAME, tuned, trialOf(9));
    // The second trial is handed the copy as it sounds now: the first trial.
    await trials.begin(GAME, soundWith(9), trialOf(6, 'Rain'));
    expect(gainOf(gameCopyName(GAME), dir)).toBe(6);
    expect(trials.current(GAME)?.name).toBe('Rain');

    await trials.stop(GAME);
    expect(gainOf(gameCopyName(GAME), dir)).toBe(3);
  });

  it('kept by Use stays, and leaves no backup to bring the old sound back', async () => {
    const trials = createGameTrials();
    await trials.begin(GAME, tuned, trialOf(9));
    const kept = await trials.keep(GAME);
    expect(kept?.people).toEqual({ post: 42, author: 'someone' });
    expect(gainOf(gameCopyName(GAME), dir)).toBe(9);
    expect(doesPresetExist(`${gameCopyName(GAME)}-trial`, dir)).toBe(false);
    expect(doesPresetExist(`${gameOriginName(GAME)}-trial`, dir)).toBe(false);

    // A later recover finds nothing to put back: the kept sound stays.
    await trials.recover(GAME, dir);
    expect(gainOf(gameCopyName(GAME), dir)).toBe(9);
    expect(await trials.stop(GAME)).toBeUndefined();
  });

  it('left over by a closed FluidEQ is put back the next time the game is asked for', async () => {
    await createGameTrials().begin(GAME, tuned, trialOf(9));
    // A new launch holds no trial, only the backup on disk.
    const next = createGameTrials();
    await next.recover(GAME, dir);
    expect(gainOf(gameCopyName(GAME), dir)).toBe(3);
    expect(gainOf(gameOriginName(GAME), dir)).toBe(1);
  });

  it('is not undone by recover while it is still being tried', async () => {
    // The control for the case above: the same backup, but a live trial.
    const trials = createGameTrials();
    await trials.begin(GAME, tuned, trialOf(9));
    await trials.recover(GAME, dir);
    expect(gainOf(gameCopyName(GAME), dir)).toBe(9);
  });

  it('goes with its backup when the game is reset or deleted', async () => {
    const trials = createGameTrials();
    await trials.begin(GAME, tuned, trialOf(9));
    await trials.drop(GAME, dir);
    expect(trials.current(GAME)).toBeUndefined();
    expect(doesPresetExist(`${gameCopyName(GAME)}-trial`, dir)).toBe(false);
  });
});
