/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The drawing under the right pane's cards is told which side of Brightness
 * the window is on: a theme with two sides drew white chalk on its pale board
 * there, its other two drawings having been told and this one not.
 */

import { act, render } from '@testing-library/react';
import type { IPageChannels } from 'renderer/audio/shownChannels';
import type { IDeviceDesk } from 'renderer/device/deviceDesk';
import type { IDevicePiece } from 'renderer/device/devicePiece';
import WindowDrawing from 'renderer/shell/WindowDrawing';
import type { IWindowReading } from 'renderer/shell/windowPlaces';

const PIECE: IDevicePiece = { code: '', pictures: {} };
let mockDesk: IDeviceDesk | undefined;
let mockSay: ((reading: IWindowReading) => void) | undefined;
let mockShown: IPageChannels | undefined;
let mockJoin: IPageChannels['join'] | undefined;

jest.mock('renderer/device/DeviceBoard', () => ({
  __esModule: true,
  default: ({
    desk,
    joinChannels,
  }: {
    desk: IDeviceDesk;
    joinChannels?: IPageChannels['join'];
  }) => {
    mockDesk = desk;
    mockJoin = joinChannels;
    return undefined;
  },
}));
jest.mock('renderer/audio/shownChannels', () => ({
  __esModule: true,
  default: () => mockShown,
}));
jest.mock('renderer/device/wornDevices', () => ({
  COMING: 'coming',
  leaveDevice: jest.fn(),
  useWornDevice: (_slot: string, name: string) =>
    name === 'window-output' ? PIECE : undefined,
}));
jest.mock('renderer/shell/windowPlaces', () => ({
  LIST_DRAWING: 'window-drawing__list',
  OUTPUT_PIECE: 'window-output',
  watchWindow: (say: (reading: IWindowReading) => void) => {
    mockSay = say;
    return () => {};
  },
}));
jest.mock('renderer/shell/frontSound', () => ({
  FrontReadings: () => undefined,
  useFrontSound: () => ({ sound: {}, isSounding: false }),
}));

const seen = (isLight: boolean, x = 1500): IWindowReading => ({
  places: {
    size: { W: 1920, H: 1040 },
    ratio: 1,
    page: 'dsp',
    isLight,
    spare: { x, y: 600, w: 330, h: 300 },
    zones: {},
  },
});

describe('the drawing under the cards', () => {
  it('is told the window’s side, and again when it changes with no music', () => {
    render(<WindowDrawing />);
    act(() => mockSay?.(seen(false)));
    expect(mockDesk?.controls.get('isLight')).toEqual({ value: false });

    const said = jest.fn();
    mockDesk?.onSaid(said);
    act(() => mockSay?.(seen(true)));
    expect(mockDesk?.controls.get('isLight')).toEqual({ value: true });
    expect(said).toHaveBeenCalledTimes(1);
  });

  it('is told the channels there are to show, and of none for stereo', () => {
    const { rerender } = render(<WindowDrawing />);
    act(() => mockSay?.(seen(false)));
    const told = () => [
      mockDesk?.controls.get('channels')?.value,
      mockDesk?.controls.get('channelsOf')?.value,
    ];
    expect(mockDesk?.controls.has('channels')).toBe(false);
    expect(mockJoin).toBeUndefined();

    const join = jest.fn();
    mockShown = {
      source: 'output',
      names: ['FL', 'C', 'FR', 'LFE', 'SL', 'SR'],
      read: () => undefined,
      leave: () => undefined,
      join,
    };
    rerender(<WindowDrawing />);
    act(() => mockSay?.(seen(false, 1400)));
    expect(told()).toEqual(['FL C FR LFE SL SR', 'output']);
    // And how its own thread hears them while the page is held.
    expect(mockJoin).toBe(join);

    mockShown = undefined;
    act(() => mockSay?.(seen(false, 1500)));
    expect(mockDesk?.controls.has('channels')).toBe(false);
    expect(mockDesk?.controls.has('channelsOf')).toBe(false);
  });

  it('moves in the frame its place was read in, and not in the next', () => {
    const { container } = render(<WindowDrawing />);
    act(() => mockSay?.(seen(false)));
    const left = () =>
      container.querySelector<HTMLElement>('.window-drawing__output')?.style
        .left;
    expect(left()).toBe('1500px');

    // As the app is told of it, from a frame: nothing waits on React here.
    const world = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    world.IS_REACT_ACT_ENVIRONMENT = false;
    try {
      mockSay?.(seen(false, 1357));
      expect(left()).toBe('1357px');
    } finally {
      world.IS_REACT_ACT_ENVIRONMENT = true;
    }
  });
});
