/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * What lies behind the compact player under a theme that brings its window:
 * the theme's own panels where it has panels, its own drawing of the window
 * told the player's places, and nothing at all without such a theme.
 */

import { act, render } from '@testing-library/react';
import type { TPanelZone } from 'common/lookPackSheetPanels';
import type { IDevicePiece } from 'renderer/device/devicePiece';
import type { IPlayerReading } from 'renderer/player/playerPlaces';
import PlayerSheet from 'renderer/player/PlayerSheet';

const PIECE: IDevicePiece = { code: '', pictures: {} };
let mockPiece: IDevicePiece | string | undefined;
let mockPanels: readonly TPanelZone[] = [];
let mockSay: ((reading: IPlayerReading) => void) | undefined;
const mockDrawing = jest.fn();

jest.mock('renderer/device/wornDevices', () => ({
  COMING: 'coming',
  useWornDevice: () => mockPiece,
}));
jest.mock('renderer/store/wornSheet', () => ({
  subscribeToPanels: () => () => undefined,
  wornPanels: () => mockPanels,
}));
jest.mock('renderer/shell/StillDrawing', () => ({
  __esModule: true,
  default: (told: unknown) => {
    mockDrawing(told);
    return <i data-testid="drawing" />;
  },
}));
jest.mock('renderer/player/playerPlaces', () => ({
  watchPlayer: (_root: HTMLElement, say: (reading: IPlayerReading) => void) => {
    mockSay = say;
    return () => {
      mockSay = undefined;
    };
  },
}));

const at = (y: number, h: number) => ({ x: 0, y, w: 480, h });
const OPEN: IPlayerReading = {
  places: {
    size: { W: 480, H: 900 },
    ratio: 1.5,
    page: 'player',
    isLight: false,
    title: at(0, 38),
    zones: {
      title: at(0, 38),
      player: at(210, 137),
      bar: at(347, 52),
      centre: at(399, 287),
      list: at(686, 184),
    },
  },
  end: at(870, 30),
};
const FOLDED: IPlayerReading = {
  places: {
    size: { W: 480, H: 64 },
    ratio: 1.5,
    page: 'player',
    isLight: false,
    zones: {},
  },
  strip: at(0, 64),
};

const onDrawn = jest.fn();
const show = (isFolded = false) =>
  render(<PlayerSheet isFolded={isFolded} onDrawn={onDrawn} />);
const panels = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('.player-sheet__panel')].map(
    ({ dataset, style }) => `${dataset.zone} at ${dataset.at} ${style.top}`,
  );

beforeEach(() => {
  mockPiece = PIECE;
  mockPanels = [];
  mockSay = undefined;
  mockDrawing.mockClear();
  onDrawn.mockClear();
});

describe('behind the player', () => {
  it('has nothing, and measures nothing, without a theme that brings its window', () => {
    mockPiece = undefined;
    const { container } = show();
    expect(mockSay).toBeUndefined();
    expect(container.querySelector('.player-sheet')?.children).toHaveLength(0);
  });

  it('waits for a drawing on its way as for none', () => {
    mockPiece = 'coming';
    show();
    expect(mockSay).toBeUndefined();
  });

  it('lays a panel in each part the theme has one for, and no other', () => {
    mockPanels = ['bar', 'list', 'side'];
    const { container } = show();
    act(() => mockSay?.(OPEN));
    expect(panels(container)).toEqual([
      'bar at bar 347px',
      'list at list 686px',
    ]);
  });

  it('closes the foot with what the head is made of, or the transport', () => {
    mockPanels = ['player', 'title'];
    const { container, rerender } = show();
    act(() => mockSay?.(OPEN));
    expect(panels(container)).toContain('title at end 870px');
    mockPanels = ['player'];
    rerender(<PlayerSheet isFolded={false} onDrawn={onDrawn} />);
    act(() => mockSay?.(OPEN));
    expect(panels(container)).toContain('player at end 870px');
  });

  it('draws the theme’s own window from the player’s places', () => {
    const { getByTestId } = show();
    act(() => mockSay?.(OPEN));
    expect(getByTestId('drawing')).toBeTruthy();
    expect(mockDrawing).toHaveBeenLastCalledWith(
      expect.objectContaining({
        piece: PIECE,
        name: 'window',
        places: OPEN.places,
        ratio: 1.5,
        onShown: onDrawn,
      }),
    );
  });

  it('is one panel of the transport’s make on the folded line, with no drawing', () => {
    mockPanels = ['player', 'title', 'list'];
    const { container, queryByTestId } = show(true);
    act(() => mockSay?.(FOLDED));
    expect(panels(container)).toEqual(['player at strip 0px']);
    expect(queryByTestId('drawing')).toBeNull();
  });

  it('gives the player its own volume back when the drawing goes', () => {
    const { unmount } = show();
    expect(onDrawn).not.toHaveBeenCalled();
    unmount();
    expect(onDrawn).toHaveBeenCalledWith([]);
  });

  it('lays what lies under the body in the body while that scrolls, and keeps the title', () => {
    mockPanels = ['title', 'bar', 'list'];
    const { container } = show();
    const body = document.createElement('div');
    act(() =>
      mockSay?.({ ...OPEN, scroll: { element: body, top: 38, height: 832 } }),
    );
    expect(panels(container)).toEqual([
      'title at title 0px',
      'title at end 870px',
    ]);
    expect(panels(body)).toEqual(['bar at bar 309px', 'list at list 648px']);
    expect(
      body.querySelector<HTMLElement>('.player-sheet__scrolled')?.style.height,
    ).toBe('832px');
    // Two drawings: the one that goes with the body, and the title's alone,
    // which has nothing of the player's own to stand in for.
    const told = mockDrawing.mock.calls.map(([{ places, onShown }]) => [
      Object.keys(places.zones).join(' '),
      onShown !== undefined,
    ]);
    expect(told).toContainEqual(['title', false]);
    expect(told).toContainEqual(['title player bar centre list', true]);
    act(() => mockSay?.(OPEN));
    expect(body.childElementCount).toBe(0);
    expect(panels(container)).toContain('bar at bar 347px');
  });
});
