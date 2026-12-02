/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A listening context renders to no device: Chromium opens a playback stream
 * for any context with the default sink, and Windows processes it like any
 * other stream on that output (`silentAudioContext.ts`).
 */

import createSilentAudioContext from 'renderer/audio/silentAudioContext';

const made: unknown[] = [];

beforeEach(() => {
  made.length = 0;
  Object.assign(globalThis, {
    AudioContext: jest.fn((options: unknown) => {
      made.push(options);
      return { options };
    }),
  });
});

afterEach(() => {
  Reflect.deleteProperty(globalThis, 'AudioContext');
});

describe('a silent audio context', () => {
  it('asks for no output device', () => {
    createSilentAudioContext();
    expect(made).toEqual([{ sinkId: { type: 'none' } }]);
  });

  it('keeps the options it is given, and the sink is always none', () => {
    createSilentAudioContext({ sampleRate: 44_100, latencyHint: 'playback' });
    // An options object that named a device of its own still gets none.
    createSilentAudioContext({ sinkId: 'speakers' } as AudioContextOptions);
    expect(made).toEqual([
      { sampleRate: 44_100, latencyHint: 'playback', sinkId: { type: 'none' } },
      { sinkId: { type: 'none' } },
    ]);
  });
});
