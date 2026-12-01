/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * "Set as desktop background" on a scene's page in the gallery: offered for a
 * scene this account plays, and only where the desktop can take a
 * visualizer. A scene not yet in the looks is added first — the desktop
 * plays only what the looks hold — and the press then opens the one dialog
 * every control sets a background through. A scene not owned has the page's
 * own Get as its way in, not a second lock here.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { IGalleryScene } from 'common/plusGallery';
import type { IWallpaperState } from 'common/wallpaper';
import { addGalleryScene, useAddingScenes } from 'renderer/plus/galleryActions';
import SceneDesktopAction from 'renderer/plus/SceneDesktopAction';
import { useOwnsLook } from 'renderer/plus/sceneStore';
import { openWallpaperDialog } from 'renderer/wallpaper/wallpaperDialogs';
import { useWallpaperState } from 'renderer/wallpaper/wallpaperStore';

jest.mock('renderer/plus/galleryActions', () => ({
  addGalleryScene: jest.fn(),
  useAddingScenes: jest.fn(),
}));
jest.mock('renderer/plus/sceneStore', () => ({
  useOwnsLook: jest.fn(),
}));
jest.mock('renderer/wallpaper/wallpaperDialogs', () => ({
  openWallpaperDialog: jest.fn(),
  useWallpaperDialog: jest.fn(),
  closeWallpaperDialog: jest.fn(),
  openWallpaperManager: jest.fn(),
}));
jest.mock('renderer/wallpaper/wallpaperStore', () => ({
  useWallpaperState: jest.fn(),
  useWallpaperMutation: jest.fn(),
  stopWallpaper: jest.fn(),
  startWallpaper: jest.fn(),
}));

const LOOK = 'premium:road-trip-3d';
const scene = {
  lookId: LOOK,
  sceneId: 'road-trip-3d',
  version: 1,
} as unknown as IGalleryScene;

const display = (id: number) =>
  ({ id }) as unknown as IWallpaperState['displays'][number];

const showing = (displayId: number, phase = 'running') =>
  ({
    displayId,
    lookId: LOOK,
    phase,
  }) as unknown as IWallpaperState['screens'][number];

const withDesktop = (over: Partial<IWallpaperState> = {}) =>
  jest.mocked(useWallpaperState).mockReturnValue({
    supported: true,
    displays: [display(1)],
    screens: [],
    pauseOnBattery: false,
    ...over,
  });

const owning = (owned: boolean) =>
  jest.mocked(useOwnsLook).mockReturnValue(owned);

const page = (current: boolean, unavailable = false) => (
  <SceneDesktopAction
    scene={scene}
    name="Road Trip 3D"
    current={current}
    unavailable={unavailable}
  />
);

const setButton = () =>
  screen.getByRole('button', { name: 'Set as desktop background' });

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useAddingScenes).mockReturnValue(new Set());
});

describe('the desktop background button on a scene page', () => {
  it('opens the monitors dialog at once for a scene already in the looks', () => {
    withDesktop();
    owning(true);
    render(page(true));
    expect(useOwnsLook).toHaveBeenCalledWith(LOOK);
    fireEvent.click(setButton());
    expect(openWallpaperDialog).toHaveBeenCalledWith(LOOK);
    expect(addGalleryScene).not.toHaveBeenCalled();
  });

  it('adds an owned scene to the looks first, then opens the dialog', async () => {
    withDesktop();
    owning(true);
    let added: (ok: boolean) => void = () => undefined;
    jest.mocked(addGalleryScene).mockReturnValue(
      new Promise((resolve) => {
        added = resolve;
      }),
    );
    render(page(false));
    fireEvent.click(setButton());
    expect(addGalleryScene).toHaveBeenCalledWith(scene, 'Road Trip 3D');
    // Not before the looks hold it: the dialog names and plays it from there.
    expect(openWallpaperDialog).not.toHaveBeenCalled();
    await act(async () => added(true));
    expect(openWallpaperDialog).toHaveBeenCalledWith(LOOK);
  });

  it('opens nothing when the add fails', async () => {
    withDesktop();
    owning(true);
    jest.mocked(addGalleryScene).mockResolvedValue(false);
    render(page(false));
    await act(async () => fireEvent.click(setButton()));
    expect(addGalleryScene).toHaveBeenCalled();
    expect(openWallpaperDialog).not.toHaveBeenCalled();
  });

  it('opens nothing for a page the member has already left', async () => {
    withDesktop();
    owning(true);
    let added: (ok: boolean) => void = () => undefined;
    jest.mocked(addGalleryScene).mockReturnValue(
      new Promise((resolve) => {
        added = resolve;
      }),
    );
    const { unmount } = render(page(false));
    fireEvent.click(setButton());
    unmount();
    await act(async () => added(true));
    expect(openWallpaperDialog).not.toHaveBeenCalled();
  });

  it('turns while the scene is being added, and takes no second add', () => {
    withDesktop();
    owning(true);
    jest.mocked(useAddingScenes).mockReturnValue(new Set([LOOK]));
    render(page(false));
    const button = setButton();
    expect(button).toHaveClass('is-running');
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
    expect(addGalleryScene).not.toHaveBeenCalled();
    expect(openWallpaperDialog).not.toHaveBeenCalled();
  });

  it('cannot be pressed for a scene the page could not fetch', () => {
    withDesktop();
    owning(true);
    render(page(false, true));
    expect(setButton()).toBeDisabled();
  });

  it('says the scene is on the desktop once every monitor shows it', () => {
    owning(true);
    withDesktop({ screens: [showing(1)] });
    render(page(true));
    const button = screen.getByRole('button', { name: 'On your desktop' });
    expect(button).toHaveClass('is-on');
    // Already there when the page opened: stated, not announced.
    expect(button).not.toHaveClass('is-arrived');
  });

  it('marks the arrival when it reaches the desktop during the visit', () => {
    owning(true);
    withDesktop();
    const { rerender } = render(page(true));
    withDesktop({ screens: [showing(1, 'starting')] });
    rerender(page(true));
    expect(
      screen.getByRole('button', { name: 'Starting desktop background…' }),
    ).toHaveClass('is-running');
    withDesktop({ screens: [showing(1)] });
    rerender(page(true));
    expect(screen.getByRole('button', { name: 'On your desktop' })).toHaveClass(
      'is-arrived',
    );
  });

  it('offers another monitor while one still shows something else', () => {
    owning(true);
    withDesktop({ displays: [display(1), display(2)], screens: [showing(1)] });
    render(page(true));
    const button = screen.getByRole('button', {
      name: 'Set on another monitor',
    });
    // Still marked as on the desktop: the words have moved to the next step.
    expect(button).toHaveClass('is-on');
    fireEvent.click(button);
    expect(openWallpaperDialog).toHaveBeenCalledWith(LOOK);
  });

  /**
   * A scene's file stays on disk when it is no longer owned, and the page is
   * drawn from what is installed: without the check the button reached
   * accounts the desktop manager then refused, at the end of the dialog.
   */
  it('is not there for a scene this account does not own (locked)', () => {
    withDesktop();
    owning(false);
    const { container } = render(page(true));
    expect(container).toBeEmptyDOMElement();
    expect(openWallpaperDialog).not.toHaveBeenCalled();
    expect(addGalleryScene).not.toHaveBeenCalled();
  });

  it('is not there at all where the desktop cannot take a visualizer', () => {
    owning(true);
    withDesktop({ supported: false });
    const { container, rerender } = render(page(false));
    expect(container).toBeEmptyDOMElement();
    withDesktop({ displays: [] });
    rerender(page(false));
    expect(container).toBeEmptyDOMElement();
  });
});
