/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { render } from '@testing-library/react';
import {
  LiveAudioProvider,
  useLiveAudioControl,
} from '../../../renderer/audio/LiveAudioContext';

const localFrame = { points: [{ x: 100, y: 3 }], waveform: [0.5] };
let mockSenderFrame: object | undefined;

// The frames are a store since 2026-11-16 (read and subscribe), so a frame
// no longer re-renders the provider; this one never changes.
jest.mock('../../../renderer/graph/useLiveOutputSpectrum', () => {
  const shown = { points: [], waveform: [] };
  const frames = { read: () => shown, subscribe: () => () => undefined };
  return {
    __esModule: true,
    default: () => ({
      control: {
        claim: () => () => undefined,
        isPaused: false,
        readFrame: () => localFrame,
        retry: () => Promise.resolve(true),
      },
      frame: frames,
    }),
  };
});
// The hook hands back the frame it shows and a read of the next one, which a
// desktop background asks for while another PC is sending the music.
jest.mock('../../../renderer/remoteAudio/useSenderSpectrum', () => ({
  __esModule: true,
  default: () => ({
    frame: mockSenderFrame,
    readFrame: () => Promise.resolve(mockSenderFrame),
  }),
}));
jest.mock('../../../renderer/utils/FluidEqContext', () => ({
  ...jest
    .requireActual('__tests__/utils/fluidEqHookMocks')
    .eqHooksFrom(() => ({ isEnabled: true })),
}));

const read: { current: (() => unknown) | undefined } = { current: undefined };
function Reader() {
  read.current = useLiveAudioControl().readFrame;
  return null;
}

describe('the draw-time frame', () => {
  it('is the local capture read at the moment of drawing', () => {
    mockSenderFrame = undefined;
    render(
      <LiveAudioProvider>
        <Reader />
      </LiveAudioProvider>,
    );
    expect(read.current?.()).toBe(localFrame);
  });

  // The meter and the title bar's wave read this computer's final output,
  // after the engine, even while it shares its sound (3cdc03479): the shared
  // analysis is measured before the engine, so the preamp never reached them.
  it('stays the final output of this computer while it shares its sound', () => {
    mockSenderFrame = { points: [{ x: 100, y: 9 }], waveform: [] };
    render(
      <LiveAudioProvider>
        <Reader />
      </LiveAudioProvider>,
    );
    expect(read.current?.()).toBe(localFrame);
  });
});
