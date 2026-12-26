/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * When the meter under the outputs shows channels (Ivan, 2026-12-25: "only
 * show if we are playing 5.1 or 7.1 audio or if they are using speakers that
 * are like that", "don't show this for stereo").
 */

import { act, renderHook } from '@testing-library/react';
import type { IChannelLevel, ISongChannels } from 'common/channelLevels';
import { createChannelReader } from 'renderer/audio/channelReader';
import useShownChannels from 'renderer/audio/shownChannels';

let mockVersion = '1.44.0.0';
let mockOutput: { endpoint: string; channels?: number } | undefined;

jest.mock('renderer/utils/useAudioEngineStatus', () => ({
  useKnownAudioEngineStatus: () => ({
    engine: 'fluid',
    fluid: { dllVersion: mockVersion },
  }),
}));
jest.mock('renderer/utils/useListenedOutput', () => ({
  useListenedOutput: (isFluid: boolean) => ({
    known: isFluid,
    output: isFluid ? mockOutput : undefined,
  }),
}));

const levels = (names: string): IChannelLevel[] =>
  names.split(' ').map((name) => ({ name, peak: 0.5, rms: 0.25 }));
const FIVE_ONE = levels('FL C FR LFE SL SR');

let hear: ((channels: ISongChannels) => void) | undefined;
let tellState: ((state: string) => void) | undefined;
const bridge = {
  setDspHostChannels: jest.fn(async () => true),
  onDspHostChannels: jest.fn((listener: typeof hear) => {
    hear = listener;
    return () => {
      hear = undefined;
    };
  }),
  onDspHostState: jest.fn((listener: typeof tellState) => {
    tellState = listener;
    return () => {
      tellState = undefined;
    };
  }),
  readEngineChannels: jest.fn(
    async (): Promise<IChannelLevel[] | null | undefined> => undefined,
  ),
};

const play = (song: IChannelLevel[], isPlaying = true) =>
  act(() => hear?.({ levels: song, isPlaying }));

beforeEach(() => {
  jest.clearAllMocks();
  mockVersion = '1.44.0.0';
  mockOutput = { endpoint: '{A}', channels: 2 };
  Object.assign(window, { electron: { ipcRenderer: bridge } });
});

it('shows none for stereo, and asks the engine nothing', () => {
  const { result } = renderHook(() => useShownChannels());
  expect(result.current).toBeUndefined();
  play(levels('FL FR'));
  expect(result.current).toBeUndefined();
  play([]);
  expect(result.current).toBeUndefined();
  expect(bridge.readEngineChannels).not.toHaveBeenCalled();
});

it("shows a 5.1 song's own through a stereo output, each reading once", () => {
  const { result } = renderHook(() => useShownChannels());
  play(FIVE_ONE);
  expect(result.current).toMatchObject({
    source: 'song',
    names: ['FL', 'C', 'FR', 'LFE', 'SL', 'SR'],
  });
  const shown = result.current;
  expect(shown?.read()).toEqual(FIVE_ONE);
  expect(shown?.read()).toBeUndefined();
  // A new reading of the same song is not another meter.
  play(FIVE_ONE);
  expect(result.current).toBe(shown);
  play([]);
  expect(result.current).toBeUndefined();
});

it('keeps them through a pause, until something else is heard', () => {
  const { result } = renderHook(() => useShownChannels());
  play(FIVE_ONE);
  // Playing, the drawing's word that it is at rest is a silent passage.
  act(() => result.current?.leave());
  expect(result.current?.source).toBe('song');
  play(FIVE_ONE, false);
  expect(result.current?.source).toBe('song');
  act(() => result.current?.leave());
  expect(result.current).toBeUndefined();
  play(FIVE_ONE);
  expect(result.current?.source).toBe('song');
});

it('shows those of an output that takes more than two, whatever plays', async () => {
  mockOutput = { endpoint: '{A}', channels: 8 };
  bridge.readEngineChannels.mockResolvedValueOnce(FIVE_ONE);
  const { result } = renderHook(() => useShownChannels());
  expect(result.current).toMatchObject({
    source: 'output',
    names: ['FL', 'C', 'FR', 'LFE', 'SL', 'SR', 'RL', 'RR'],
  });
  expect(result.current?.read()).toBeUndefined();
  // One question at a time, however many frames are drawn meanwhile.
  result.current?.read();
  expect(bridge.readEngineChannels.mock.calls).toEqual([['{A}']]);
  await act(async () => undefined);
  expect(result.current?.read()).toEqual(FIVE_ONE);
});

it('leaves the output of an engine that does not measure them in stereo', () => {
  mockOutput = { endpoint: '{A}', channels: 8 };
  mockVersion = '1.43.0.0';
  const { result } = renderHook(() => useShownChannels());
  expect(result.current).toBeUndefined();
});

it('stands between two readings, and is nothing once they stop coming', () => {
  const { result } = renderHook(() => useShownChannels());
  play(FIVE_ONE);
  if (!result.current) {
    throw new Error('no channels to read');
  }
  const { read } = createChannelReader(result.current);
  expect(read(8)).toEqual(FIVE_ONE);
  // The player's readings are 25 ms apart: three frames with none are nothing.
  expect([read(8), read(8), read(8)]).toEqual([FIVE_ONE, FIVE_ONE, FIVE_ONE]);
  expect(read(100)).toEqual([]);
  play(FIVE_ONE);
  expect(read(8)).toEqual(FIVE_ONE);
});

it('leaves a song that has stopped once something else has sounded a while', () => {
  const { result } = renderHook(() => useShownChannels());
  play(FIVE_ONE);
  if (!result.current) {
    throw new Error('no channels to read');
  }
  const { drawn } = createChannelReader(result.current);
  play(FIVE_ONE, false);
  const frames = (count: number, isMoving: boolean, isHeard: boolean) =>
    act(() => {
      for (let at = 0; at < count; at += 1) {
        drawn(isMoving, isHeard, 8);
      }
    });
  // Its own end, the silence of a pause, and a click in it.
  frames(400, true, true);
  frames(400, false, false);
  frames(100, false, true);
  frames(1, false, false);
  frames(100, false, true);
  expect(result.current?.source).toBe('song');
  frames(30, false, true);
  expect(result.current).toBeUndefined();
});

it('measures nothing for a window that is not on screen', () => {
  let isHidden = false;
  const hidden = jest
    .spyOn(document, 'hidden', 'get')
    .mockImplementation(() => isHidden);
  const show = (isShown: boolean) => {
    isHidden = !isShown;
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
  };
  mockOutput = { endpoint: '{A}', channels: 8 };
  const { unmount } = renderHook(() => useShownChannels());
  show(false);
  expect(bridge.setDspHostChannels).toHaveBeenLastCalledWith(false);
  expect(bridge.readEngineChannels.mock.calls).toEqual([[null]]);
  show(true);
  expect(bridge.setDspHostChannels).toHaveBeenLastCalledWith(true);
  expect(bridge.readEngineChannels).toHaveBeenCalledTimes(1);
  unmount();
  expect(bridge.readEngineChannels.mock.calls).toEqual([[null], [null]]);
  hidden.mockRestore();
});

it('asks the player while a meter shows, again when it starts, and lets go', () => {
  const first = renderHook(() => useShownChannels());
  const second = renderHook(() => useShownChannels());
  expect(bridge.setDspHostChannels.mock.calls).toEqual([[true]]);
  act(() => tellState?.('ready'));
  expect(bridge.setDspHostChannels.mock.calls).toEqual([[true], [true]]);
  first.unmount();
  expect(bridge.setDspHostChannels).toHaveBeenCalledTimes(2);
  second.unmount();
  expect(bridge.setDspHostChannels).toHaveBeenLastCalledWith(false);
  expect(hear).toBeUndefined();
});
