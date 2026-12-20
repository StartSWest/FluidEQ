/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Where FluidEQ used to offer a desktop background it now sends the listener
 * to FluidWallpapers (Ivan, 2026-12-04): "Get" until it is installed, "Open"
 * once it is, asked again when the window comes back to the front; and the
 * one word, said once, to a listener whose background played here.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import DesktopMovedNotice from '../../../renderer/fluidWallpapers/DesktopMovedNotice';
import {
  FluidWallpapersButton,
  FluidWallpapersRailRow,
  FluidWallpapersMenuLine,
} from '../../../renderer/fluidWallpapers/FluidWallpapersPointers';
import { resetFluidWallpapersStoreForTesting } from '../../../renderer/fluidWallpapers/fluidWallpapersStore';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));

interface IBridge {
  fluidWallpapersInstalled: jest.Mock<Promise<unknown>, []>;
  openFluidWallpapers: jest.Mock<Promise<void>, []>;
  desktopMovedDue: jest.Mock<Promise<unknown>, []>;
  desktopMovedAnswered: jest.Mock<Promise<void>, []>;
}

let bridge: IBridge;

const giveBridge = ({
  installed = false,
  due = false,
}: { installed?: boolean; due?: boolean } = {}) => {
  bridge = {
    fluidWallpapersInstalled: jest.fn(() => Promise.resolve(installed)),
    openFluidWallpapers: jest.fn(() => Promise.resolve()),
    desktopMovedDue: jest.fn(() => Promise.resolve(due)),
    desktopMovedAnswered: jest.fn(() => Promise.resolve()),
  };
  window.electron = {
    ipcRenderer: bridge,
  } as unknown as typeof window.electron;
};

beforeEach(() => {
  resetFluidWallpapersStoreForTesting();
});

/** Lets the bridge's answers land inside React's act. */
const settle = () =>
  act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });

describe('the button that sends a listener to FluidWallpapers', () => {
  it('says Get while it is not installed, and the press goes through main', async () => {
    giveBridge({ installed: false });
    render(<FluidWallpapersButton className="button small" />);
    await settle();
    const button = screen.getByRole('button', { name: 'fluidWallpapers.get' });
    // The loud style where the place asks for it: the app's own classes.
    expect(button).toHaveClass('button', 'small');
    fireEvent.click(button);
    expect(bridge.openFluidWallpapers).toHaveBeenCalledTimes(1);
  });

  it('says Open once it is installed', async () => {
    giveBridge({ installed: true });
    render(<FluidWallpapersButton className="button small" />);
    await settle();
    expect(
      screen.getByRole('button', { name: 'fluidWallpapers.open' }),
    ).toBeInTheDocument();
  });

  it('asks again when the window comes back to the front, once for every button', async () => {
    giveBridge({ installed: false });
    render(
      <>
        <FluidWallpapersButton className="button small" />
        <FluidWallpapersRailRow />
      </>,
    );
    await settle();
    expect(bridge.fluidWallpapersInstalled).toHaveBeenCalledTimes(1);
    expect(
      screen.getAllByRole('button', { name: 'fluidWallpapers.get' }),
    ).toHaveLength(2);
    // Installed meanwhile, in another window.
    bridge.fluidWallpapersInstalled.mockResolvedValue(true);
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    await settle();
    expect(bridge.fluidWallpapersInstalled).toHaveBeenCalledTimes(2);
    expect(
      screen.getAllByRole('button', { name: 'fluidWallpapers.open' }),
    ).toHaveLength(2);
  });

  it('stops asking once no button is left', async () => {
    giveBridge();
    const view = render(<FluidWallpapersButton className="button small" />);
    await settle();
    view.unmount();
    act(() => {
      window.dispatchEvent(new Event('focus'));
    });
    await settle();
    expect(bridge.fluidWallpapersInstalled).toHaveBeenCalledTimes(1);
  });

  it('reads an install check that failed as not installed', async () => {
    giveBridge();
    bridge.fluidWallpapersInstalled.mockRejectedValue(new Error('gone'));
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    try {
      render(<FluidWallpapersButton className="button small" />);
      await settle();
      expect(
        screen.getByRole('button', { name: 'fluidWallpapers.get' }),
      ).toBeInTheDocument();
      expect(error).toHaveBeenCalledTimes(1);
    } finally {
      error.mockRestore();
    }
  });
});

describe("the graph view menu's line", () => {
  it('closes the menu and goes to FluidWallpapers in one press', async () => {
    giveBridge({ installed: true });
    const onChoose = jest.fn();
    render(
      <FluidWallpapersMenuLine
        sceneLookId="premium:synthwave"
        onChoose={onChoose}
      />,
    );
    await settle();
    const line = screen.getByRole('menuitem');
    expect(line).toHaveTextContent('fluidWallpapers.menu.ask');
    expect(line).toHaveTextContent('fluidWallpapers.open');
    fireEvent.click(line);
    expect(onChoose).toHaveBeenCalledTimes(1);
    expect(bridge.openFluidWallpapers).toHaveBeenCalledTimes(1);
    // On the scene the graph plays (Ivan, 2026-12-06).
    expect(bridge.openFluidWallpapers).toHaveBeenCalledWith(
      'premium:synthwave',
    );
  });
});

describe('the one word that desktop backgrounds moved', () => {
  const show = async (due: boolean) => {
    giveBridge({ due });
    const view = render(<DesktopMovedNotice />);
    await settle();
    return view;
  };

  it('is not said to a listener who never had one playing', async () => {
    await show(false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(bridge.desktopMovedDue).toHaveBeenCalledTimes(1);
  });

  it('is said with going there loud and Not now quiet', async () => {
    await show(true);
    expect(
      screen.getByRole('dialog', { name: 'fluidWallpapers.moved.title' }),
    ).toBeInTheDocument();
    const go = screen.getByRole('button', { name: 'fluidWallpapers.get' });
    const notNow = screen.getByRole('button', {
      name: 'fluidWallpapers.moved.notNow',
    });
    expect(go).toHaveClass('button', 'small');
    expect(go).not.toHaveClass('subtle');
    expect(notNow).toHaveClass('button', 'small', 'subtle');
  });

  it('is answered by going there, and opens FluidWallpapers', async () => {
    await show(true);
    fireEvent.click(
      screen.getByRole('button', { name: 'fluidWallpapers.get' }),
    );
    expect(bridge.desktopMovedAnswered).toHaveBeenCalledTimes(1);
    expect(bridge.openFluidWallpapers).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('is answered by Not now, and opens nothing', async () => {
    await show(true);
    fireEvent.click(
      screen.getByRole('button', { name: 'fluidWallpapers.moved.notNow' }),
    );
    expect(bridge.desktopMovedAnswered).toHaveBeenCalledTimes(1);
    expect(bridge.openFluidWallpapers).not.toHaveBeenCalled();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
