/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A pick's curve message carries its rack, and main takes the rack before
 * the flush that writes the curve, so both reach the engine together. Sent
 * apart, the new curve played under the old rack for 90 to 480 ms
 * (engine.log, 2026-12-14).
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

const RACK = { deviceId: 'main', generation: 3, settings: { enabled: true } };
const CURVE = { enabled: true, bands: [] };

const fire = async (args: unknown[]) => {
  const handler = handlers.get(ChannelEnum.SET_VOICING);
  if (!handler) {
    throw new Error('Missing SET_VOICING handler');
  }
  await handler({ reply: jest.fn() }, args);
};

const setUp = () => {
  const state: IState = getDefaultState();
  const update = jest.fn().mockResolvedValue(undefined);
  const error = jest.fn();
  const stage = jest.fn();
  registerLayersIpc({
    state,
    handleUpdate: update,
    handleError: error,
    applyingLayer: jest.fn(),
    stageOutputDsp: stage,
  });
  return { state, update, error, stage };
};

const stagedBeforeFlush = (stage: jest.Mock, update: jest.Mock): boolean =>
  stage.mock.invocationCallOrder[0] < update.mock.invocationCallOrder[0];

describe('The curve message and its rack', () => {
  it('takes a preset’s rack before the flush that writes its curve', async () => {
    const { state, update, error, stage } = setUp();
    await fire(['dsp:rock', 1, CURVE, RACK]);
    expect(error).not.toHaveBeenCalled();
    expect(state.voicing?.profileId).toBe('dsp:rock');
    expect(stage).toHaveBeenCalledWith(RACK);
    expect(update).toHaveBeenCalledTimes(1);
    expect(stagedBeforeFlush(stage, update)).toBe(true);
  });

  it('takes the rack with None, the layer emptied', async () => {
    const { state, update, stage } = setUp();
    await fire(['', 1, null, RACK]);
    expect(state.voicing?.profileId).toBe('');
    expect(stage).toHaveBeenCalledWith(RACK);
    expect(stagedBeforeFlush(stage, update)).toBe(true);
  });

  it('takes no rack with a curve it refuses, and writes nothing', async () => {
    const { update, error, stage } = setUp();
    await fire(['no-such-profile', 1, null, RACK]);
    expect(error).toHaveBeenCalled();
    expect(stage).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
  });
});
