/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import measureTrack from '../../../renderer/library/player/measureTrack';
import { analyzeInputTrack } from '../../../renderer/dsp/inputNormalizer';

jest.mock('../../../renderer/dsp/inputNormalizer');

const LEVEL = { version: 3, foldTrimDb: 0 };
const HERE = { version: 3 };
const bytes = new ArrayBuffer(8);

const libraryTrackLevel = jest.fn();
const stopLibraryTrackLevel = jest.fn();

const options = (signal = new AbortController().signal) => ({
  signal,
  isCancelled: () => false,
  onProgress: jest.fn(),
});

beforeEach(() => {
  jest.clearAllMocks();
  (analyzeInputTrack as jest.Mock).mockResolvedValue(HERE);
  libraryTrackLevel.mockResolvedValue(LEVEL);
  window.electron = {
    ipcRenderer: { libraryTrackLevel, stopLibraryTrackLevel },
  } as unknown as typeof window.electron;
});

describe('who measures a song', () => {
  it('is the window for one or two channels, from the bytes it has', async () => {
    const asked = options();
    expect(await measureTrack({ id: 'a', channels: 2 }, bytes, asked)).toBe(
      HERE,
    );
    expect(analyzeInputTrack).toHaveBeenCalledWith(bytes, asked);
    expect(await measureTrack({ id: 'a' }, bytes, options())).toBe(HERE);
    expect(libraryTrackLevel).not.toHaveBeenCalled();
  });

  it('is the player’s program for a stereo song too big to be handed over', async () => {
    expect(
      await measureTrack({ id: 'big', channels: 2 }, undefined, options()),
    ).toBe(LEVEL);
    expect(await measureTrack({ id: 'untold' }, undefined, options())).toBe(
      LEVEL,
    );
    expect(libraryTrackLevel.mock.calls).toEqual([['big'], ['untold']]);
    expect(analyzeInputTrack).not.toHaveBeenCalled();
    // A file that is gone has no bytes either, and nobody can measure it.
    libraryTrackLevel.mockResolvedValue(undefined);
    expect(
      await measureTrack({ id: 'gone', channels: 2 }, undefined, options()),
    ).toBeUndefined();
  });

  it('is the player’s program for more, with or without the bytes', async () => {
    const asked = options();
    expect(await measureTrack({ id: 'w', channels: 8 }, undefined, asked)).toBe(
      LEVEL,
    );
    expect(asked.onProgress).toHaveBeenCalledWith({ fraction: 1 });
    expect(await measureTrack({ id: 'w', channels: 6 }, bytes, options())).toBe(
      LEVEL,
    );
    expect(libraryTrackLevel.mock.calls).toEqual([['w'], ['w']]);
    expect(analyzeInputTrack).not.toHaveBeenCalled();
    expect(stopLibraryTrackLevel).not.toHaveBeenCalled();
  });

  it('stops it when the queue moves on, and takes no late answer', async () => {
    let answer: (level: unknown) => void = () => undefined;
    libraryTrackLevel.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    const controller = new AbortController();
    const level = measureTrack(
      { id: 'w', channels: 8 },
      undefined,
      options(controller.signal),
    );
    controller.abort();
    expect(stopLibraryTrackLevel).toHaveBeenCalledWith('w');
    answer(LEVEL);
    expect(await level).toBeUndefined();
    // And asks for nothing on behalf of a song already left.
    libraryTrackLevel.mockClear();
    expect(
      await measureTrack(
        { id: 'w', channels: 8 },
        undefined,
        options(controller.signal),
      ),
    ).toBeUndefined();
    expect(libraryTrackLevel).not.toHaveBeenCalled();
  });
});
