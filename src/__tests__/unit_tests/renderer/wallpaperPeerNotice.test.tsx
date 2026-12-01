/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type {
  IWallpaperScreen,
  IWallpaperState,
} from '../../../common/wallpaper';
import WallpaperDialog from '../../../renderer/wallpaper/WallpaperDialog';
import WallpaperManageDialog from '../../../renderer/wallpaper/WallpaperManageDialog';
import { WallpaperStatus } from '../../../renderer/wallpaper/WallpaperControls';
import {
  openInFluidWallpapers,
  useWallpaperState,
} from '../../../renderer/wallpaper/wallpaperStore';

// While FluidWallpapers' engine plays every monitor (engine priority), the
// desktop dialogs say so where the person works, offer the way there, and
// stop offering the controls its engine does not take (Ivan, 2026-11-30:
// "it won't let me since it is playing from desktop wallpaper"). Every case
// beside its control: the same desk with FluidEQ's own engine.

jest.mock('../../../renderer/wallpaper/wallpaperStore', () => ({
  useWallpaperState: jest.fn(),
  useWallpaperMutation: () => ({ pending: false }),
  startWallpaper: jest.fn(async () => ({ screens: [] })),
  stopWallpaper: jest.fn(async () => ({ screens: [] })),
  pauseWallpaper: jest.fn(async () => ({ screens: [] })),
  openInFluidWallpapers: jest.fn(),
}));
jest.mock('../../../renderer/wallpaper/wallpaperLooks', () => ({
  __esModule: true,
  default: () => (lookId: string) => ({
    name: lookId === 'premium:aurora' ? 'Aurora' : 'Alpine',
    swatch: ['#0b1f2c', '#00e5cf'],
    picture: { lookId, version: '1' },
  }),
}));
jest.mock('../../../renderer/graph/lookThumbnails', () => ({
  useLookThumbnail: () => ({ state: 'none' }),
}));
jest.mock('../../../renderer/utils/graphOverlaySettings', () => ({
  getWatchedGraphWave: () => ({ height: 0.75, position: 0.1 }),
  MIN_GRAPH_WAVE_HEIGHT: 0.05,
}));
jest.mock('../../../renderer/utils/graphStyle', () => ({
  useSceneLook: () => null,
}));

const displays: IWallpaperState['displays'] = [
  { id: 1, label: '', x: 0, y: 0, width: 2560, height: 1440, primary: true },
  {
    id: 2,
    label: 'Odyssey G5',
    x: 2560,
    y: 0,
    width: 2560,
    height: 1440,
    primary: false,
  },
];

/** A monitor FluidWallpapers plays: it takes FluidEQ's Pause and Stop. */
const theirs = (displayId: number): IWallpaperScreen => ({
  displayId,
  lookId: 'premium:aurora',
  wave: { height: 1, position: 0 },
  motion: 'music',
  phase: 'running',
  peer: { name: 'Aurora', reached: true },
});

const desk = (playedBy: boolean, screens: IWallpaperScreen[]) =>
  jest.mocked(useWallpaperState).mockReturnValue({
    supported: true,
    displays,
    screens,
    pauseOnBattery: false,
    ...(playedBy ? { playedBy: 'fluidwallpapers' as const } : {}),
  });

const NOTICE = /FluidWallpapers is playing your desktop/;

beforeEach(() => {
  jest.clearAllMocks();
});

describe('the Desktop background dialog', () => {
  it('says FluidWallpapers plays it, opens it there, and offers only what reaches it', () => {
    desk(true, [theirs(1), theirs(2)]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    const note = screen.getByRole('note');
    expect(within(note).getByText(NOTICE)).toBeInTheDocument();
    const open = within(note).getByRole('button', {
      name: 'Open in FluidWallpapers',
    });
    // The suggested way on wears the loud style.
    expect(open).toHaveClass('button', 'small');
    expect(open).not.toHaveClass('subtle');
    fireEvent.click(open);
    expect(openInFluidWallpapers).toHaveBeenCalledTimes(1);
    // Nothing that would do nothing: no Follow graph, no Calm, no hour.
    expect(screen.queryByRole('button', { name: /Follow graph/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Calm/ })).toBeNull();
    expect(screen.queryByText('Time of day')).toBeNull();
    // Pause and Stop reach its monitors, and stay.
    expect(screen.getAllByRole('button', { name: 'Pause' })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: 'Stop' })).toHaveLength(2);
  });

  it("(control) with FluidEQ's own engine: no notice, and every control", () => {
    desk(false, [
      { ...theirs(1), peer: undefined },
      { ...theirs(2), peer: undefined },
    ]);
    render(<WallpaperManageDialog onClose={jest.fn()} />);
    expect(screen.queryByRole('note')).toBeNull();
    expect(screen.queryByText(NOTICE)).toBeNull();
    expect(
      screen.getAllByRole('button', { name: /Follow graph/ }),
    ).toHaveLength(2);
    expect(screen.getAllByText('Time of day')).toHaveLength(2);
  });
});

describe('the Set dialog', () => {
  it('says so, holds the choices its engine does not take, and keeps the scene and the frame rate', () => {
    desk(true, [theirs(1)]);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    expect(
      within(screen.getByRole('note')).getByRole('button', {
        name: 'Open in FluidWallpapers',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: /With the music/ }),
    ).toBeDisabled();
    expect(screen.getByRole('radio', { name: /Calm/ })).toBeDisabled();
    expect(
      screen.getByRole('checkbox', { name: 'Interactive' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('checkbox', { name: 'Follow graph' }),
    ).toBeDisabled();
    // The frame rate travels with the scene: it stays.
    const rates = within(
      screen.getByRole('radiogroup', { name: 'Frame rate' }),
    ).getAllByRole('radio');
    rates.forEach((rate) => expect(rate).toBeEnabled());
    expect(
      screen.getByRole('button', { name: 'Set background' }),
    ).toBeEnabled();
  });

  it("(control) with FluidEQ's own engine every choice is open", () => {
    desk(false, []);
    render(<WallpaperDialog lookId="premium:alpine" onClose={jest.fn()} />);
    expect(screen.queryByRole('note')).toBeNull();
    expect(screen.getByRole('radio', { name: /Calm/ })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Interactive' })).toBeEnabled();
  });
});

describe('the status beside the gallery', () => {
  it('says where the desktop plays', () => {
    desk(true, [theirs(1)]);
    const { unmount } = render(<WallpaperStatus />);
    expect(screen.getByText('Playing in FluidWallpapers')).toBeInTheDocument();
    unmount();
    desk(false, [{ ...theirs(1), peer: undefined }]);
    render(<WallpaperStatus />);
    expect(screen.queryByText('Playing in FluidWallpapers')).toBeNull();
    expect(
      screen.getByText('Desktop background is playing'),
    ).toBeInTheDocument();
  });
});
