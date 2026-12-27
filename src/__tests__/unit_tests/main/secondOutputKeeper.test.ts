/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The second outputs kept and kept playing by main, with nobody asking: from
 * the first reading of Windows' outputs, through one let go, one that fails,
 * the main output moving and every output being closed at once. No window
 * is in any of these: the page used to start each output and main closed
 * them all when that page went, so a second output was only as alive as the
 * window.
 */

import fs from 'fs';
import os from 'os';
import path from 'path';
import type { TOutputDelayCallback } from '../../../common/outputDelay';
import type { IAudioDevice } from '../../../common/profileTypes';
import type { ISecondOutputChoice } from '../../../common/secondOutputs';
import {
  createSecondOutputKeeper,
  secondOutputChoiceFile,
} from '../../../main/secondOutputKeeper';

const A = '{aaaaaaaa-1111-1111-1111-111111111111}';
const B = '{bbbbbbbb-2222-2222-2222-222222222222}';
const C = '{cccccccc-3333-3333-3333-333333333333}';

const output = (guid: string, isDefault = false): IAudioDevice => ({
  id: `id-${guid.slice(1, 2)}`,
  name: `Output ${guid.slice(1, 2).toUpperCase()}`,
  guid,
  isDefault,
  isActive: true,
});
/** Windows' outputs with `main` as the main one. */
const outputs = (main: string) =>
  [A, B, C].map((guid) => output(guid, guid === main));

interface IStart {
  guid: string;
  volume: number;
  onFailure: () => void;
  onDelay: TOutputDelayCallback;
  opens: (isOpen: boolean) => void;
  fails: (error: Error) => void;
}

/** The routes as the keeper sees them: asked, and answering when told to. */
const aKeeper = (kept?: ISecondOutputChoice) => {
  const starts: IStart[] = [];
  const stops: string[] = [];
  const levels: [string, number][] = [];
  let levelFails = false;
  let closeAll: () => void = () => undefined;
  const save = jest.fn();
  const tell = jest.fn();
  const tellDelay = jest.fn();
  const keeper = createSecondOutputKeeper({
    routes: {
      start: (guid, volume, onFailure, onDelay) =>
        new Promise<boolean>((resolve, reject) => {
          starts.push({
            guid,
            volume,
            onFailure,
            onDelay,
            opens: resolve,
            fails: reject,
          });
        }),
      stop: async (guid) => {
        stops.push(guid);
      },
      setVolume: async (guid, volume) => {
        levels.push([guid, volume]);
        if (levelFails) {
          throw new Error('the helper has gone');
        }
      },
      onReset: (listener) => {
        closeAll = listener;
      },
    },
    load: () => kept,
    save,
    tell,
    tellDelay,
  });
  return {
    keeper,
    starts,
    stops,
    levels,
    save,
    tell,
    tellDelay,
    /** Every route closed at once, as around a change of an output's format. */
    closeAll: () => closeAll(),
    failLevels: () => {
      levelFails = true;
    },
  };
};

/** Lets what a settled start leads to happen. */
const settled = async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
};

describe('second outputs kept by main', () => {
  it('plays a chosen output from the first reading of the outputs, with nobody asking', async () => {
    const { keeper, starts, tell } = aKeeper({
      guids: [B],
      volumes: { [B]: 0.4 },
    });
    // Nothing is opened before Windows has said which output is the main one.
    expect(starts).toEqual([]);

    keeper.outputsRead(outputs(A));

    expect(starts.map(({ guid, volume }) => [guid, volume])).toEqual([
      [B, 0.4],
    ]);
    expect(keeper.state().running).toEqual([]);
    starts[0].opens(true);
    await settled();
    expect(keeper.state().running).toEqual([B]);
    expect(tell).toHaveBeenLastCalledWith(
      expect.objectContaining({ isKept: true, guids: [B], running: [B] }),
    );
  });

  it('opens nothing while no output is the main one', () => {
    const { keeper, starts } = aKeeper({ guids: [B], volumes: {} });

    keeper.outputsRead([A, B, C].map((guid) => output(guid)));

    expect(starts).toEqual([]);
  });

  it('never plays the main output into itself, or an output that is not there', () => {
    const { keeper, starts } = aKeeper({ guids: [A, B, C], volumes: {} });

    keeper.outputsRead([output(A, true), { ...output(B), isActive: false }]);

    expect(starts).toEqual([]);
    // THE CONTROL: the same choice with B plugged in and C there plays both.
    keeper.outputsRead(outputs(A));
    expect(starts.map(({ guid }) => guid)).toEqual([B, C]);
  });

  it('keeps an output chosen by hand, and lets go of one', async () => {
    const { keeper, starts, stops, save } = aKeeper({ guids: [], volumes: {} });
    keeper.outputsRead(outputs(A));

    keeper.toggle(C);
    expect(save).toHaveBeenLastCalledWith({ guids: [C], volumes: {} });
    expect(starts.map(({ guid, volume }) => [guid, volume])).toEqual([[C, 1]]);
    starts[0].opens(true);
    await settled();

    keeper.toggle(C);
    expect(save).toHaveBeenLastCalledWith({ guids: [], volumes: {} });
    expect(stops).toEqual([C]);
    expect(keeper.state().running).toEqual([]);
  });

  it('plays a level moved by hand at once, and keeps it', async () => {
    const { keeper, starts, levels, save } = aKeeper({
      guids: [B],
      volumes: {},
    });
    keeper.outputsRead(outputs(A));
    starts[0].opens(true);
    await settled();
    levels.length = 0;

    keeper.setVolume(B, 0.25);

    expect(levels).toEqual([[B, 0.25]]);
    expect(save).toHaveBeenLastCalledWith({
      guids: [B],
      volumes: { [B]: 0.25 },
    });
    expect(keeper.state().volumes).toEqual({ [B]: 0.25 });
  });

  it('opens at the level it was moved to while it opened', async () => {
    const { keeper, starts, levels } = aKeeper({ guids: [B], volumes: {} });
    keeper.outputsRead(outputs(A));

    keeper.setVolume(B, 0.6);
    // Not open yet: there is nothing to turn down.
    expect(levels).toEqual([]);
    starts[0].opens(true);
    await settled();

    expect(levels).toEqual([[B, 0.6]]);
  });

  it('closes one let go while it opened, and opens it again when asked before it had closed', async () => {
    const { keeper, starts, stops } = aKeeper({ guids: [], volumes: {} });
    keeper.outputsRead(outputs(A));
    keeper.toggle(B);
    keeper.toggle(B);
    expect(stops).toEqual([B]);
    keeper.toggle(B);
    // One start is still in flight: a second beside it would be two streams.
    expect(starts).toHaveLength(1);

    // The first was stopped before it opened.
    starts[0].opens(false);
    await settled();

    expect(starts).toHaveLength(2);
    starts[1].opens(true);
    await settled();
    expect(keeper.state().running).toEqual([B]);
    expect(keeper.state().failed).toEqual([]);
  });

  it('says an output that could not be opened, and does not try it again by itself', async () => {
    const { keeper, starts, tell } = aKeeper({ guids: [B], volumes: {} });
    keeper.outputsRead(outputs(A));

    starts[0].fails(new Error('The second output is unavailable.'));
    await settled();

    expect(keeper.state().failed).toEqual([B]);
    expect(tell).toHaveBeenLastCalledWith(
      expect.objectContaining({ failed: [B] }),
    );
    // The same reading again: an output that fails once a second would be
    // opened once a second.
    keeper.outputsRead(outputs(A));
    expect(starts).toHaveLength(1);

    // THE CONTROL: the hand lets it go and takes it again, and it is tried.
    keeper.toggle(B);
    expect(keeper.state().failed).toEqual([]);
    keeper.toggle(B);
    expect(starts).toHaveLength(2);
  });

  it('says an output that stopped playing by itself', async () => {
    const { keeper, starts, stops } = aKeeper({ guids: [B], volumes: {} });
    keeper.outputsRead(outputs(A));
    starts[0].opens(true);
    await settled();

    starts[0].onFailure();

    expect(keeper.state().running).toEqual([]);
    expect(keeper.state().failed).toEqual([B]);
    expect(stops).toEqual([B]);
  });

  it('stops an output whose level can no longer be set', async () => {
    const { keeper, starts, failLevels } = aKeeper({ guids: [B], volumes: {} });
    keeper.outputsRead(outputs(A));
    starts[0].opens(true);
    await settled();
    failLevels();

    keeper.setVolume(B, 0.5);
    await settled();

    expect(keeper.state().running).toEqual([]);
    expect(keeper.state().failed).toEqual([B]);
  });

  it('tries an unplugged output again when it is plugged back in', async () => {
    const { keeper, starts } = aKeeper({ guids: [B], volumes: {} });
    keeper.outputsRead(outputs(A));
    starts[0].opens(true);
    await settled();
    starts[0].onFailure();

    keeper.outputsRead([output(A, true), output(C)]);
    expect(keeper.state().failed).toEqual([]);
    keeper.outputsRead(outputs(A));

    expect(starts).toHaveLength(2);
    // And it is still chosen: pulling a plug is not letting an output go.
    expect(keeper.state().guids).toEqual([B]);
  });
});

describe('the main output moving', () => {
  it('trades places with a chosen output made the main one', async () => {
    const { keeper, starts, stops, save } = aKeeper({
      guids: [B, C],
      volumes: {},
    });
    keeper.outputsRead(outputs(A));
    starts.forEach((start) => start.opens(true));
    await settled();

    keeper.outputsRead(outputs(B));

    // A, which was the main output, takes B's place; C stays as it was.
    expect(save).toHaveBeenLastCalledWith({ guids: [A, C], volumes: {} });
    expect(stops).toEqual([B]);
    expect(starts.map(({ guid }) => guid)).toEqual([B, C, A]);
    expect(keeper.state().running).toEqual([C]);
  });

  it('clears the choice when the main output moves to one that was not chosen', async () => {
    const { keeper, starts, stops, save } = aKeeper({
      guids: [B],
      volumes: {},
    });
    keeper.outputsRead(outputs(A));
    starts[0].opens(true);
    await settled();

    keeper.outputsRead(outputs(C));

    expect(save).toHaveBeenLastCalledWith({ guids: [], volumes: {} });
    expect(stops).toEqual([B]);
    expect(keeper.state().guids).toEqual([]);
  });

  it('tries what failed against the old main output against the new one', async () => {
    const { keeper, starts } = aKeeper({ guids: [B, C], volumes: {} });
    keeper.outputsRead(outputs(A));
    starts[0].fails(new Error('refused'));
    starts[1].opens(true);
    await settled();
    expect(keeper.state().failed).toEqual([B]);

    keeper.outputsRead(outputs(C));

    // C became the main output and A took its place; B is tried again.
    expect(keeper.state().failed).toEqual([]);
    expect(starts.slice(2).map(({ guid }) => guid)).toEqual([A, B]);
  });

  it('keeps the choice of the last session through the first reading of a launch', () => {
    // Nothing, and then an output: finding out, not a move. Taken for one,
    // every launch would clear what was chosen.
    const { keeper, save } = aKeeper({ guids: [B], volumes: {} });

    keeper.outputsRead([]);
    keeper.outputsRead(outputs(C));

    expect(save).not.toHaveBeenCalled();
    expect(keeper.state().guids).toEqual([B]);
  });
});

describe('every second output closed at once', () => {
  it('asks for each again, and takes nothing more from the ones that were closed', async () => {
    const { keeper, starts, closeAll } = aKeeper({ guids: [B], volumes: {} });
    keeper.outputsRead(outputs(A));
    starts[0].opens(true);
    await settled();

    closeAll();

    expect(keeper.state().running).toEqual([]);
    expect(starts).toHaveLength(2);
    // The closed one's last words are nobody's: it has not failed, it was closed.
    starts[0].onFailure();
    starts[0].onDelay(40, 'engine');
    expect(keeper.state().failed).toEqual([]);
    expect(keeper.state().delays).toEqual({});
    starts[1].opens(true);
    await settled();
    expect(keeper.state().running).toEqual([B]);
  });

  it('leaves the output opening again alone when the one from before settles', async () => {
    const { keeper, starts, stops, closeAll } = aKeeper({
      guids: [B],
      volumes: {},
    });
    keeper.outputsRead(outputs(A));

    closeAll();
    // The routes close what was opening when everything is closed, and say
    // it did not open. The same endpoint is already opening again: a stop
    // sent for the old one would take the new one down.
    starts[0].opens(false);
    await settled();

    expect(stops).toEqual([]);
    expect(keeper.state().failed).toEqual([]);
    expect(starts).toHaveLength(2);
    starts[1].opens(true);
    await settled();
    expect(keeper.state().running).toEqual([B]);
  });

  it('starts nothing again once FluidEQ is ending', async () => {
    const { keeper, starts, closeAll } = aKeeper({ guids: [B], volumes: {} });
    keeper.outputsRead(outputs(A));
    starts[0].opens(true);
    await settled();

    keeper.close();
    closeAll();
    keeper.outputsRead(outputs(A));
    keeper.toggle(C);

    expect(starts).toHaveLength(1);
  });
});

describe('how far behind a second output plays', () => {
  it('is told as it is reported, and kept for a window built later', async () => {
    const { keeper, starts, tellDelay } = aKeeper({ guids: [B], volumes: {} });
    keeper.outputsRead(outputs(A));
    starts[0].opens(true);
    await settled();

    starts[0].onDelay(36, 'engine');
    starts[0].onDelay(41.6);

    expect(tellDelay.mock.calls).toEqual([
      [B, { milliseconds: 36, kind: 'engine' }],
      [B, { milliseconds: 41.6, kind: 'buffer' }],
    ]);
    expect(keeper.state().delays).toEqual({
      [B]: { milliseconds: 41.6, kind: 'buffer' },
    });
    // An output that stopped has no delay.
    keeper.toggle(B);
    expect(keeper.state().delays).toEqual({});
  });
});

describe('the choice the page kept before main did', () => {
  it('is taken once by a main that never kept one, and played', () => {
    const { keeper, starts, save } = aKeeper(undefined);
    keeper.outputsRead(outputs(A));
    expect(keeper.state().isKept).toBe(false);

    keeper.adopt({ guids: [B, 'not an endpoint'], volumes: { [B]: 0.5 } });

    expect(save).toHaveBeenLastCalledWith({
      guids: [B],
      volumes: { [B]: 0.5 },
    });
    expect(keeper.state().isKept).toBe(true);
    expect(starts.map(({ guid, volume }) => [guid, volume])).toEqual([
      [B, 0.5],
    ]);

    // Once: a second page with another idea of the choice changes nothing.
    keeper.adopt({ guids: [C], volumes: {} });
    expect(keeper.state().guids).toEqual([B]);
  });

  it('is never taken over a choice main has', () => {
    const { keeper, save } = aKeeper({ guids: [], volumes: {} });

    keeper.adopt({ guids: [B], volumes: {} });

    expect(save).not.toHaveBeenCalled();
    expect(keeper.state().guids).toEqual([]);
  });

  it('keeps nothing chosen when what the page hands over is no choice', () => {
    const { keeper, save } = aKeeper(undefined);

    keeper.adopt('fluideq');

    expect(save).toHaveBeenLastCalledWith({ guids: [], volumes: {} });
    expect(keeper.state().isKept).toBe(true);
  });
});

describe('the choice in its file', () => {
  let folder: string;
  beforeEach(() => {
    folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fluideq-second-outputs-'));
  });
  afterEach(() => {
    fs.rmSync(folder, { recursive: true, force: true });
  });

  it('is no choice yet while there is no file', () => {
    expect(
      secondOutputChoiceFile(path.join(folder, 'second-outputs.json')).load(),
    ).toBeUndefined();
  });

  it('is read as it was written, and nothing else is taken for one', () => {
    const file = path.join(folder, 'second-outputs.json');
    fs.writeFileSync(
      file,
      JSON.stringify({
        guids: [B, 'x', B.toUpperCase()],
        volumes: { [B]: 7, x: 1 },
      }),
    );
    // A level out of range is brought in; what is no endpoint is left out.
    expect(secondOutputChoiceFile(file).load()).toEqual({
      guids: [B],
      volumes: { [B]: 1 },
    });

    fs.writeFileSync(file, '{ not json');
    expect(secondOutputChoiceFile(file).load()).toBeUndefined();
  });
});
