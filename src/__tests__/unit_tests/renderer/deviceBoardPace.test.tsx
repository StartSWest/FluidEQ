/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How often a theme's device is drawn (`DeviceBoard.tsx`): on every frame of
 * a display of up to 200 a second and on every other one of a faster, as the
 * window's own meters are (`framePace.ts`). Each frame of a device is written,
 * read and painted whole, and at 240 a second three of them on one page did
 * twice the work of what an eye follows.
 */

import { render } from '@testing-library/react';
import DeviceBoard from '../../../renderer/device/DeviceBoard';
import { createDeviceDesk } from '../../../renderer/device/deviceDesk';
import type { IGraphLoopFrame } from '../../../renderer/dsp/graphLoop';

const mockFrame = jest.fn();
let mockPaint: ((frame: IGraphLoopFrame) => void) | undefined;
let mockIsLive = true;

jest.mock('../../../renderer/dsp/graphLoop', () => ({
  startGraphLoop: (paint: (frame: IGraphLoopFrame) => void) => {
    mockPaint = paint;
    return {
      schedule: () => undefined,
      paint: () => undefined,
      stop: () => undefined,
    };
  },
}));
jest.mock('../../../renderer/dsp/store', () => ({
  readDspAnalysisLive: () => mockIsLive,
}));
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));
jest.mock('../../../renderer/device/pageRoom', () => ({
  watchPageRoom: () => () => undefined,
}));
jest.mock('../../../renderer/device/deviceClient', () => ({
  startDevice: () => ({
    needs: new Promise(() => {}),
    size: () => undefined,
    state: () => undefined,
    frame: mockFrame,
    plan: () => new Promise(() => {}),
    dispose: () => undefined,
  }),
}));

const realObserver = globalThis.ResizeObserver;
let clock = 1000;

beforeEach(() => {
  mockFrame.mockClear();
  mockIsLive = true;
  clock = 1000;
  jest.spyOn(performance, 'now').mockImplementation(() => clock);
  globalThis.ResizeObserver = jest.fn(() => ({
    observe: () => undefined,
    unobserve: () => undefined,
    disconnect: () => undefined,
  })) as unknown as typeof ResizeObserver;
  render(
    <DeviceBoard
      desk={createDeviceDesk()}
      piece={{ code: '', pictures: {} }}
      isOn
      onFailed={() => undefined}
    />,
  );
});

afterEach(() => {
  jest.restoreAllMocks();
  globalThis.ResizeObserver = realObserver;
});

/** A second of a display's frames: how many of them the device was drawn on. */
const aSecondAt = (rate: number, schedule = jest.fn()) => {
  mockFrame.mockClear();
  for (let frame = 0; frame < rate; frame += 1) {
    clock += 1000 / rate;
    mockPaint?.({ schedule });
  }
  return mockFrame.mock.calls.length;
};

it.each([
  [32, 32],
  [60, 60],
  [144, 144],
  [240, 120],
])('on a display of %i a second it is drawn %i times', (rate, drawn) => {
  // The one before its first second is a wake from rest.
  mockPaint?.({ schedule: () => undefined });
  expect(aSecondAt(rate)).toBe(drawn);
});

it('is drawn on the first frame after a rest, whatever the pace', () => {
  aSecondAt(240);
  mockFrame.mockClear();
  clock += 5000;
  mockPaint?.({ schedule: () => undefined });
  expect(mockFrame).toHaveBeenCalledTimes(1);
});

it('asks for another frame where it passes one over, so the last is always drawn', () => {
  mockIsLive = false;
  mockPaint?.({ schedule: () => undefined });
  const schedule = jest.fn();
  // Long after the sound, when nothing but this asks for frames.
  clock += 4;
  mockPaint?.({ schedule });
  expect(mockFrame).toHaveBeenCalledTimes(1);
  expect(schedule).toHaveBeenCalledTimes(1);
  clock += 4;
  mockPaint?.({ schedule });
  expect(mockFrame).toHaveBeenCalledTimes(2);
});
