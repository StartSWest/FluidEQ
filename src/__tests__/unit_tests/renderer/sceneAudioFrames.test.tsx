/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { act, render } from '@testing-library/react';
import {
  LiveAudioProvider,
  useLiveAudioFrame,
} from '../../../renderer/audio/LiveAudioContext';
import { createLiveFrameStore } from '../../../renderer/audio/liveFrameStore';
import {
  useSceneAudio,
  type ISceneAudio,
} from '../../../renderer/audio/SceneAudioContext';

const mockCaptured = createLiveFrameStore({
  graphPoints: [],
  isClipping: false,
  outputLevels: [],
  points: [],
  waveform: [],
});
jest.mock('../../../renderer/graph/useLiveOutputSpectrum', () => {
  const control = {
    claim: () => () => undefined,
    isPaused: false,
    readFrame: () => undefined,
    retry: () => Promise.resolve(true),
  };
  return {
    __esModule: true,
    default: () => ({ control, frame: mockCaptured }),
  };
});
jest.mock('../../../renderer/remoteAudio/useSenderSpectrum', () => ({
  __esModule: true,
  default: () => ({ frame: undefined, readFrame: () => undefined }),
}));
jest.mock('../../../renderer/utils/FluidEqContext', () => ({
  ...jest
    .requireActual('__tests__/utils/fluidEqHookMocks')
    .eqHooksFrom(() => ({ isEnabled: true })),
}));

/**
 * What a scene hears was a value of a context at the top of the window, so
 * every block of music had React go through all of it for whoever read it.
 */
it('hands a scene each new frame without rendering anybody for it', () => {
  const rendered = { scene: 0, reading: 0 };
  let audio: ISceneAudio | undefined;
  function Scene() {
    audio = useSceneAudio();
    rendered.scene += 1;
    return null;
  }
  // The control: a component that prints the frame does render for each.
  function Reading() {
    useLiveAudioFrame();
    rendered.reading += 1;
    return null;
  }
  render(
    <LiveAudioProvider>
      <Scene />
      <Reading />
    </LiveAudioProvider>,
  );
  const before = { ...rendered };
  const told = jest.fn();
  audio?.frames.subscribe(told);
  [1, 2, 3].forEach((y) =>
    act(() => mockCaptured.publish({ points: [{ x: 100, y }] })),
  );
  expect(rendered.scene).toBe(before.scene);
  expect(rendered.reading).toBe(before.reading + 3);
  expect(told).toHaveBeenCalledTimes(3);
  expect(audio?.frames.read().points).toEqual([{ x: 100, y: 3 }]);
});
