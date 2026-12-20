/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { act, render, screen } from '@testing-library/react';
import FoldStrip from 'renderer/player/FoldStrip';
import PlayerTitleStrip from 'renderer/player/PlayerTitleStrip';
import { setPlayerPetShown } from 'renderer/player/playerPet';

// The name's tail listens to the live sound; nothing plays here.
jest.mock('renderer/audio/LiveAudioContext', () => ({
  ...jest.requireActual('renderer/audio/LiveAudioContext'),
  useLiveAudioFrameListener: () => undefined,
}));
// The pet hears the live sound through its own provider; here she is a
// marker, so the strip's own choice to seat her is what is tested.
jest.mock('renderer/SupportPet', () => ({
  SupportPetPerched: () => <span data-testid="perched-pet" />,
}));
jest.mock('renderer/player/PlayerMarkMenu', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('renderer/player/WindowModeSwitch', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('renderer/player/windowModeStore', () => ({
  setWindowPinned: jest.fn(() => Promise.resolve()),
  useWindowMode: () => ({ mode: 'player', isPinned: false }),
}));
jest.mock('renderer/player/usePlayerSource', () => ({
  __esModule: true,
  default: () => undefined,
}));
jest.mock('renderer/player/usePlayerClock', () => ({
  __esModule: true,
  // As the real clock answers with nothing playing: a duration of 0, never
  // none. Left undefined, the seek line was handed NaN for its range.
  default: () => ({
    second: undefined,
    durationMs: 0,
    hasPosition: false,
  }),
}));
jest.mock('renderer/player/libraryDeck', () => ({
  useLibraryDeck: () => undefined,
}));
jest.mock('renderer/utils/useEqualizerPower', () => ({
  __esModule: true,
  default: () => ({
    isEnabled: true,
    isBlockingError: false,
    toggle: jest.fn(() => Promise.resolve()),
  }),
}));

const on = (platform: string) => {
  window.electron = {
    platform,
    ipcRenderer: {
      on: jest.fn(() => () => undefined),
      sendMessage: jest.fn(),
      minimizeWindow: jest.fn(() => Promise.resolve()),
      closeWindow: jest.fn(() => Promise.resolve()),
    },
  } as unknown as typeof window.electron;
};

beforeEach(() => {
  window.ResizeObserver = jest.fn(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  })) as unknown as typeof window.ResizeObserver;
});

describe("the player's strips on each system", () => {
  it("draw Windows' minimise and close, and no place for traffic lights, on Windows", () => {
    on('win32');
    const { container, unmount } = render(
      <PlayerTitleStrip onFold={jest.fn()} onOpenPage={jest.fn()} />,
    );
    expect(
      screen.getByRole('button', { name: 'Minimize FluidEQ' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Close FluidEQ' }),
    ).toBeInTheDocument();
    expect(container.querySelector('.traffic-light-slot')).toBeNull();
    unmount();

    render(<FoldStrip onUnfold={jest.fn()} hasContributed={false} />);
    expect(
      screen.getByRole('button', { name: 'Minimize FluidEQ' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Close FluidEQ' }),
    ).toBeInTheDocument();
  });

  it("leave minimise and close to a Mac's own traffic lights, and keep unfold", () => {
    on('darwin');
    const { container, unmount } = render(
      <PlayerTitleStrip onFold={jest.fn()} onOpenPage={jest.fn()} />,
    );
    expect(
      screen.queryByRole('button', { name: 'Minimize FluidEQ' }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Close FluidEQ' })).toBeNull();
    expect(container.querySelector('.traffic-light-slot')).not.toBeNull();
    unmount();

    const fold = render(
      <FoldStrip onUnfold={jest.fn()} hasContributed={false} />,
    );
    expect(
      screen.queryByRole('button', { name: 'Minimize FluidEQ' }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Close FluidEQ' })).toBeNull();
    expect(
      screen.getAllByRole('button', { name: 'Unfold' }).length,
    ).toBeGreaterThan(0);
    expect(fold.container.querySelector('.traffic-light-slot')).not.toBeNull();
  });

  // Ivan, 2026-11-28: "in folded line ... also show the pet to the right
  // too": seated there, and gone with the amp menu's Show the pet.
  it('seats the pet on the folded line unless the amp menu hides her', () => {
    on('win32');
    act(() => setPlayerPetShown(true));
    const fold = render(
      <FoldStrip onUnfold={jest.fn()} hasContributed={false} />,
    );
    expect(screen.getByTestId('perched-pet')).toBeInTheDocument();
    act(() => setPlayerPetShown(false));
    expect(screen.queryByTestId('perched-pet')).toBeNull();
    fold.unmount();
    act(() => setPlayerPetShown(true));
  });
});
