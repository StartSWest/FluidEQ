/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Punch's line in the Compact player (Ivan, 2026-12-18, option 3): what it
 * shows, what it asks main for, and when it stands locked with its reason in
 * the tooltip. Where it stands on each face is `ampSoundRows` and
 * `ampToneRow`; how it looks is not here: jsdom lays nothing out
 * (`look-at-ui`).
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import PlayerPunch from 'renderer/player/PlayerPunch';
import { publishPunch } from 'renderer/utils/punchStore';

const mockShell = {
  isEnabled: true,
  isAutoPreAmpOn: true,
  isBlockingError: false,
  refreshState: jest.fn(async () => undefined),
  setGlobalError: jest.fn(),
};
let mockEngine: 'fluid' | 'apo' = 'fluid';
let mockDllVersion: string | undefined = '1.36.0.0';
const mockSetPunch = jest.fn<Promise<void>, [unknown]>(async () => undefined);

jest.mock('renderer/utils/FluidEqContext', () => ({
  useFluidEqShell: () => mockShell,
}));
jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('renderer/utils/audioEngineContext', () => ({
  useCurrentEngine: () => mockEngine,
}));
jest.mock('renderer/utils/useAudioEngineStatus', () => ({
  useKnownAudioEngineStatus: () => ({
    engine: mockEngine,
    fluid: { dllVersion: mockDllVersion },
  }),
}));
jest.mock('renderer/utils/equalizerApi', () => ({
  setPunch: (punch: unknown) => mockSetPunch(punch),
}));

const line = () => document.querySelector('.player-punch') as HTMLElement;
const slider = () =>
  screen.getByRole('slider', { name: 'sidebar.punch' }) as HTMLInputElement;
// jsdom has no PointerEvent, and fireEvent.pointerDown drops its keys with
// it: a mouse event of the pointer's type carries them to React's handler.
const press = (init: MouseEventInit) =>
  new MouseEvent('pointerdown', { bubbles: true, cancelable: true, ...init });
const radio = (name: string) =>
  screen.getByRole('radio', { name }) as HTMLButtonElement;

describe('Punch’s line in the Compact player', () => {
  beforeEach(() => {
    mockShell.isEnabled = true;
    mockShell.isAutoPreAmpOn = true;
    mockShell.isBlockingError = false;
    mockEngine = 'fluid';
    mockDllVersion = '1.36.0.0';
    jest.clearAllMocks();
    act(() => publishPunch({ db: 4.5, character: 'tight' }));
  });

  it('shows the output’s own Punch: its amount on the slider and in figures, and its return', () => {
    render(<PlayerPunch />);
    expect(slider().value).toBe('4.5');
    expect(slider()).toHaveAttribute('aria-valuetext', '+4.5 player.unit.db');
    expect(line().querySelector('.player-punch__amount')?.textContent).toBe(
      '+4.5player.unit.db',
    );
    expect(radio('sidebar.punch.tight')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(line()).not.toHaveClass('is-locked');
    expect(line().title).toBe('sidebar.punch.hint');
  });

  it('asks for the amount slid to with the return kept, then reads back', async () => {
    act(() => publishPunch({ db: 4.5, character: 'breathe' }));
    render(<PlayerPunch />);
    await act(async () => {
      fireEvent.change(slider(), { target: { value: '7' } });
    });
    expect(mockSetPunch).toHaveBeenCalledWith({ db: 7, character: 'breathe' });
    expect(mockShell.refreshState).toHaveBeenCalledTimes(1);
  });

  it('asks for the other return with the amount kept', async () => {
    render(<PlayerPunch />);
    await act(async () => {
      fireEvent.click(radio('sidebar.punch.breathe'));
    });
    expect(mockSetPunch).toHaveBeenCalledWith({
      db: 4.5,
      character: 'breathe',
    });
  });

  it('goes back to 0 on Ctrl+click, as the amp’s faders do', async () => {
    render(<PlayerPunch />);
    await act(async () => {
      fireEvent(slider(), press({ ctrlKey: true }));
    });
    expect(mockSetPunch).toHaveBeenCalledWith({ db: 0, character: 'tight' });
    // A plain press is the slider's own and asks for nothing by itself.
    mockSetPunch.mockClear();
    await act(async () => {
      fireEvent(slider(), press({}));
    });
    expect(mockSetPunch).not.toHaveBeenCalled();
  });

  it('dims the returns while there is no Punch to come back from', () => {
    act(() => publishPunch({ db: 0, character: 'tight' }));
    render(<PlayerPunch />);
    expect(slider()).not.toBeDisabled();
    expect(line().querySelector('.player-punch__amount')).toHaveClass(
      'is-flat',
    );
    expect(radio('sidebar.punch.tight')).toBeDisabled();
    expect(radio('sidebar.punch.breathe')).toBeDisabled();
  });

  it.each([
    [
      'Auto normalize is off',
      () => {
        mockShell.isAutoPreAmpOn = false;
      },
      'sidebar.punch.needsAuto',
    ],
    [
      'the engine is from before it',
      () => {
        mockDllVersion = '1.35.0.0';
      },
      'sidebar.punch.needsEngine',
    ],
    [
      'Equalizer APO is the engine',
      () => {
        mockEngine = 'apo';
      },
      'sidebar.punch.needsFluid',
    ],
    [
      'the equalizer is switched off',
      () => {
        mockShell.isEnabled = false;
      },
      'sidebar.punch.hint',
    ],
  ])('stands locked, in its place, when %s', (_name, arrange, reason) => {
    arrange();
    render(<PlayerPunch />);
    expect(line()).toHaveClass('is-locked');
    expect(line().title).toBe(reason);
    expect(slider()).toBeDisabled();
    expect(radio('sidebar.punch.tight')).toBeDisabled();
    expect(radio('sidebar.punch.breathe')).toBeDisabled();
    // Still drawn whole: the section never changes height with it.
    expect(line().querySelector('.player-punch__amount')?.textContent).toBe(
      '+4.5player.unit.db',
    );
  });
});
