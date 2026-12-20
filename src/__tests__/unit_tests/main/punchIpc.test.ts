/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Punch's message to main, from its dial and its two shapes in the side bar:
 * an amount and a return, saved with the output's profile, and nothing else —
 * a malformed message must never read as none and take somebody's Punch off.
 */

import ChannelEnum from 'common/channels';
import { getDefaultState, IState } from 'common/constants';
import { registerLayersIpc } from 'main/ipc/layers';

type Handler = (event: { reply: jest.Mock }, args?: unknown) => Promise<void>;
const handlers = new Map<string, Handler>();
jest.mock('electron', () => ({
  ipcMain: {
    on: (channel: string, handler: Handler) => handlers.set(channel, handler),
  },
  dialog: { showOpenDialog: jest.fn(), showSaveDialog: jest.fn() },
}));
jest.mock('main/registry', () => ({ getConfigPath: jest.fn() }));

const fire = async (args?: unknown) => {
  const handler = handlers.get(ChannelEnum.SET_PUNCH);
  if (!handler) {
    throw new Error('Missing SET_PUNCH handler');
  }
  await handler({ reply: jest.fn() }, args);
};

const setUp = (punch?: IState['punch']) => {
  const state: IState = { ...getDefaultState(), punch };
  const update = jest.fn().mockResolvedValue(undefined);
  const error = jest.fn();
  registerLayersIpc({
    state,
    handleUpdate: update,
    handleError: error,
    applyingLayer: jest.fn(),
  });
  return { state, update, error };
};

describe('Punch’s message', () => {
  it('sets the amount and the return, and saves them with the profile', async () => {
    const { state, update, error } = setUp();
    await fire([{ db: 6, character: 'breathe' }]);
    expect(state.punch).toEqual({ db: 6, character: 'breathe' });
    expect(error).not.toHaveBeenCalled();
    // The active session's own path, as the cuts take: every flush renders
    // an output from its saved profile, so a value kept only in the live
    // state would never reach the engine.
    expect(update).toHaveBeenCalledWith(
      expect.anything(),
      ChannelEnum.SET_PUNCH,
      false,
      true,
    );
  });

  it('holds the amount to the dial’s range', async () => {
    const { state } = setUp();
    await fire([{ db: 40, character: 'tight' }]);
    expect(state.punch).toEqual({ db: 9, character: 'tight' });
  });

  it('keeps the return while the amount goes to none', async () => {
    const { state } = setUp({ db: 6, character: 'breathe' });
    await fire([{ db: 0, character: 'breathe' }]);
    expect(state.punch).toEqual({ db: 0, character: 'breathe' });
  });

  it.each([
    undefined,
    [],
    [null],
    [6],
    [{ character: 'tight' }],
    [{ db: Number.NaN, character: 'tight' }],
    [{ db: '6', character: 'tight' }],
  ])('refuses %p and keeps the Punch', async (args) => {
    const punch = { db: 6, character: 'breathe' } as const;
    const { state, update, error } = setUp(punch);
    await fire(args);
    expect(state.punch).toBe(punch);
    expect(error).toHaveBeenCalledTimes(1);
    expect(update).not.toHaveBeenCalled();
  });
});
