/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The tray menu's colours (`TrayMenuLink.tsx`): read once the window has been
 * drawn in them, and at once in a window that draws nothing, as one started
 * in the tray, whose first menu opened in no theme's colours.
 */

import { act, render } from '@testing-library/react';
import TrayMenuLink from 'renderer/shell/TrayMenuLink';

const mockHeard = new Set<() => void>();
jest.mock('renderer/utils/theme', () => ({
  subscribeTheme: (listener: () => void) => {
    mockHeard.add(listener);
    return () => mockHeard.delete(listener);
  },
}));
jest.mock('renderer/audio/playbackOwner', () => ({
  usePlaybackOwner: () => undefined,
}));
jest.mock('renderer/audio/transportSource', () => ({
  useLastTransportOwner: () => undefined,
  useTransportSources: () => ({}),
}));
jest.mock('renderer/audio/transportRouting', () => () => undefined);
jest.mock('renderer/components/useAutoPreAmp', () => () => ({
  isOn: false,
  isDisabled: false,
}));
jest.mock('renderer/components/useVoicingPick', () => ({
  usePlayingPreset: () => ({}),
}));
jest.mock('renderer/help/helpGuideRequests', () => ({
  requestHelpGuide: jest.fn(),
}));
jest.mock('renderer/plus/plusNavigation', () => ({ openPlusPlace: jest.fn() }));
jest.mock('renderer/plus/plusTabRequest', () => ({
  requestPlusTab: jest.fn(),
}));
jest.mock('renderer/store/wornLooks', () => ({ useWornLooks: () => ({}) }));
jest.mock('renderer/utils/trayMenuLook', () => () => ({ colours: {} }));
jest.mock('renderer/utils/useEqualizerPower', () => () => ({
  isEnabled: true,
  isBlockingError: false,
}));

const setTrayMenuLook = jest.fn(() => Promise.resolve());
const frames = new Map<number, () => void>();
let isHidden = false;

/** One frame of a window that draws. */
const drawFrame = () => {
  const due = [...frames.values()];
  frames.clear();
  act(() => due.forEach((run) => run()));
};
const tellTheme = () => act(() => mockHeard.forEach((listener) => listener()));

beforeEach(() => {
  frames.clear();
  setTrayMenuLook.mockClear();
  let last = 0;
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => {
    last += 1;
    frames.set(last, () => run(0));
    return last;
  });
  jest
    .spyOn(window, 'cancelAnimationFrame')
    .mockImplementation((id) => frames.delete(id));
  jest.spyOn(document, 'hidden', 'get').mockImplementation(() => isHidden);
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      platform: 'win32',
      ipcRenderer: {
        setTrayMenuLook,
        setTrayMenuState: () => Promise.resolve(),
        onTrayMenuAsk: () => () => undefined,
        onTrayMenuCommand: () => () => undefined,
      },
    },
  });
});
afterEach(() => {
  jest.restoreAllMocks();
  Reflect.deleteProperty(window, 'electron');
});

it('are said two frames after a theme, once for several', () => {
  isHidden = false;
  render(<TrayMenuLink />);
  tellTheme();
  tellTheme();
  expect(setTrayMenuLook).not.toHaveBeenCalled();
  drawFrame();
  expect(setTrayMenuLook).not.toHaveBeenCalled();
  drawFrame();
  expect(setTrayMenuLook).toHaveBeenCalledTimes(1);
});

it('are said at once in a window nobody sees', () => {
  isHidden = true;
  render(<TrayMenuLink />);
  expect(setTrayMenuLook).toHaveBeenCalledTimes(1);
  tellTheme();
  expect(setTrayMenuLook).toHaveBeenCalledTimes(2);
  expect(frames.size).toBe(0);
});
