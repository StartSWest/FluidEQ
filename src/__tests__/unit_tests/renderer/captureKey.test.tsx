/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import CaptureKey from 'renderer/components/CaptureKey';
import { playShutter, shutterSamples } from 'renderer/utils/shutterSound';

/**
 * The titlebar's camera flashes and clicks as it takes the picture, and only
 * then shows it (Ivan, 2026-12-25: "show a nice flash and sound of capture and
 * then show the modal").
 */
jest.mock('renderer/utils/shutterSound', () => ({
  ...jest.requireActual('renderer/utils/shutterSound'),
  playShutter: jest.fn(),
}));

const PICTURE = {
  preview: 'data:image/png;base64,',
  width: 1900,
  height: 1140,
};
const bridge = {
  takeWindowCapture: jest.fn<Promise<boolean>, []>(),
  previewWindowCapture: jest.fn<Promise<typeof PICTURE | false>, []>(),
  dropWindowCapture: jest.fn(() => Promise.resolve()),
};
const realElectron = window.electron;

beforeEach(() => {
  jest.clearAllMocks();
  bridge.takeWindowCapture.mockResolvedValue(true);
  bridge.previewWindowCapture.mockResolvedValue(PICTURE);
  Object.assign(window, { electron: { ipcRenderer: bridge } });
});
afterEach(() => {
  Object.assign(window, { electron: realElectron });
});

const press = async () => {
  render(<CaptureKey />);
  fireEvent.click(screen.getByRole('button'));
  await act(async () => {});
};
const flash = () => document.querySelector('.capture-flash');
const dialog = () => document.querySelector('.capture-share');

it('flashes and clicks once the picture is taken, and shows it after', async () => {
  let take: (isTaken: boolean) => void = () => undefined;
  bridge.takeWindowCapture.mockReturnValue(
    new Promise((resolve) => {
      take = resolve;
    }),
  );
  await press();
  // Not a moment before: the flash would be in the picture.
  expect(flash()).toBeNull();
  expect(playShutter).not.toHaveBeenCalled();

  await act(async () => take(true));
  expect(playShutter).toHaveBeenCalledTimes(1);
  const light = flash();
  expect(light).not.toBeNull();
  // The picture is here already, and waits for the flash to be over.
  expect(bridge.previewWindowCapture).toHaveBeenCalledTimes(1);
  expect(dialog()).toBeNull();

  if (light) {
    fireEvent.animationEnd(light);
  }
  expect(flash()).toBeNull();
  expect(dialog()).toBeInTheDocument();
  expect(screen.getByRole('img')).toHaveAttribute('width', '1900');
});

it('says so at once, in silence, when there is no picture', async () => {
  bridge.takeWindowCapture.mockResolvedValue(false);
  await press();
  expect(flash()).toBeNull();
  expect(playShutter).not.toHaveBeenCalled();
  expect(bridge.previewWindowCapture).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toBeInTheDocument();
});

describe('the shutter', () => {
  const RATE = 48_000;
  const samples = shutterSamples(RATE);
  const loudnessAt = (fromMs: number, toMs: number) => {
    const part = samples.slice(
      Math.round((fromMs * RATE) / 1000),
      Math.round((toMs * RATE) / 1000),
    );
    return Math.sqrt(
      part.reduce((sum, one) => sum + one * one, 0) / part.length,
    );
  };

  it('is two blows with a fall between them, and ends in silence', () => {
    expect(loudnessAt(0, 10)).toBeGreaterThan(10 * loudnessAt(70, 85));
    expect(loudnessAt(88, 98)).toBeGreaterThan(10 * loudnessAt(70, 85));
    expect(loudnessAt(225, 240)).toBeLessThan(0.001);
  });

  it('is as loud at every rate, and never loud', () => {
    [44_100, 48_000, 96_000, 192_000].forEach((rate) => {
      const loudest = Math.max(...shutterSamples(rate).map(Math.abs));
      expect(loudest).toBeCloseTo(0.42, 3);
    });
  });
});
