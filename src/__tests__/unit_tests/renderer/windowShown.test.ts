/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { act, renderHook } from '@testing-library/react';
import useMicLevels from 'renderer/mic/useMicLevels';
import useWindowShown from 'renderer/utils/useWindowShown';

const hide = (hidden: boolean) =>
  act(async () => {
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      value: hidden,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });

afterEach(() => hide(false));

/** The Mic tab's recording, which Windows shows as the mic in use. */
it('lets the microphone go while the window is away, and takes it back after', async () => {
  const stop = jest.fn();
  const getUserMedia = jest.fn(async () => {
    const track = Object.assign(new EventTarget(), { stop });
    return { getTracks: () => [track], getAudioTracks: () => [track] };
  });
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: Object.assign(new EventTarget(), {
      enumerateDevices: async () => [
        { kind: 'audioinput', deviceId: 'mic', label: 'Microphone (Yeti)' },
      ],
      getUserMedia,
    }),
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: { readDspEngineAnalysis: async () => undefined } },
  });
  renderHook(() =>
    useMicLevels('{guid}', 'Microphone (Yeti)', useWindowShown()),
  );
  await act(async () => undefined);
  expect(getUserMedia).toHaveBeenCalledTimes(1);
  expect(stop).not.toHaveBeenCalled();

  await hide(true);
  expect(stop).toHaveBeenCalledTimes(1);
  expect(getUserMedia).toHaveBeenCalledTimes(1);

  await hide(false);
  expect(getUserMedia).toHaveBeenCalledTimes(2);
});
