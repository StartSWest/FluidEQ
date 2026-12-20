/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Punch in the side bar: what it asks main for, and when it stands dimmed
 * with its reason in the tooltip. How it looks is not here: jsdom lays
 * nothing out (`look-at-ui`).
 */

import { act, fireEvent, render, screen } from '@testing-library/react';
import SideBarPunch from '../../../renderer/components/SideBarPunch';
import { publishPunch } from '../../../renderer/utils/punchStore';

const mockShell = {
  isAutoPreAmpOn: true,
  isBlockingError: false,
  refreshState: jest.fn(async () => undefined),
  setGlobalError: jest.fn(),
};
let mockEngine: 'fluid' | 'apo' = 'fluid';
let mockDllVersion: string | undefined = '1.36.0.0';
const mockSetPunch = jest.fn<Promise<void>, [unknown]>(async () => undefined);

jest.mock('../../../renderer/utils/FluidEqContext', () => ({
  useFluidEqShell: () => mockShell,
}));
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));
jest.mock('../../../renderer/utils/audioEngineContext', () => ({
  useCurrentEngine: () => mockEngine,
}));
jest.mock('../../../renderer/utils/useAudioEngineStatus', () => ({
  useKnownAudioEngineStatus: () => ({
    engine: mockEngine,
    fluid: { dllVersion: mockDllVersion },
  }),
}));
jest.mock('../../../renderer/utils/equalizerApi', () => ({
  setPunch: (punch: unknown) => mockSetPunch(punch),
}));
// The dial as two things a test can press: what it shows, and a turn to 4.5.
jest.mock(
  '../../../renderer/widgets/Knob',
  () =>
    ({
      value,
      isDisabled,
      handleChange,
    }: {
      value: number;
      isDisabled: boolean;
      handleChange: (next: number) => Promise<void>;
    }) => (
      <button
        type="button"
        data-testid="dial"
        disabled={isDisabled}
        onClick={() => {
          handleChange(4.5).catch(() => undefined);
        }}
      >
        {value}
      </button>
    ),
);

const block = () => screen.getByTestId('dial').parentElement as HTMLElement;
const radio = (name: string) =>
  screen.getByRole('radio', { name }) as HTMLButtonElement;

describe('Punch in the side bar', () => {
  beforeEach(() => {
    mockShell.isAutoPreAmpOn = true;
    mockShell.isBlockingError = false;
    mockEngine = 'fluid';
    mockDllVersion = '1.36.0.0';
    jest.clearAllMocks();
    act(() => publishPunch({ db: 6, character: 'tight' }));
  });

  it('shows the output’s own Punch', () => {
    render(<SideBarPunch />);
    expect(screen.getByTestId('dial').textContent).toBe('6');
    expect(radio('sidebar.punch.tight').getAttribute('aria-checked')).toBe(
      'true',
    );
    expect(radio('sidebar.punch.breathe').getAttribute('aria-checked')).toBe(
      'false',
    );
    expect(block().classList.contains('is-unheard')).toBe(false);
    expect(block().title).toBe('sidebar.punch.hint');
  });

  it('asks for the other return with the amount kept, then reads back', async () => {
    render(<SideBarPunch />);
    await act(async () => {
      fireEvent.click(radio('sidebar.punch.breathe'));
    });
    expect(mockSetPunch).toHaveBeenCalledWith({ db: 6, character: 'breathe' });
    expect(mockShell.refreshState).toHaveBeenCalledTimes(1);
  });

  it('asks for a turn of the dial with the return kept', async () => {
    act(() => publishPunch({ db: 6, character: 'breathe' }));
    render(<SideBarPunch />);
    await act(async () => {
      fireEvent.click(screen.getByTestId('dial'));
    });
    expect(mockSetPunch).toHaveBeenCalledWith({
      db: 4.5,
      character: 'breathe',
    });
  });

  it('writes one at a time, and next only the last one asked for', async () => {
    const release: Array<() => void> = [];
    mockSetPunch.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          release.push(resolve);
        }),
    );
    render(<SideBarPunch />);
    // A turn, then both returns pressed while the turn is still being
    // written: the dial shows each at once, and only the last is written.
    fireEvent.click(screen.getByTestId('dial'));
    fireEvent.click(radio('sidebar.punch.breathe'));
    fireEvent.click(radio('sidebar.punch.tight'));
    fireEvent.click(radio('sidebar.punch.breathe'));
    expect(mockSetPunch).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('dial').textContent).toBe('4.5');
    expect(radio('sidebar.punch.breathe').getAttribute('aria-checked')).toBe(
      'true',
    );
    await act(async () => {
      release[0]();
    });
    expect(mockSetPunch).toHaveBeenCalledTimes(2);
    expect(mockSetPunch).toHaveBeenLastCalledWith({
      db: 4.5,
      character: 'breathe',
    });
    expect(mockShell.refreshState).not.toHaveBeenCalled();
    await act(async () => {
      release[1]();
    });
    expect(mockShell.refreshState).toHaveBeenCalledTimes(1);
  });

  it('dims the returns while there is no Punch to come back from', () => {
    act(() => publishPunch({ db: 0, character: 'tight' }));
    render(<SideBarPunch />);
    expect(screen.getByTestId('dial')).toHaveProperty('disabled', false);
    expect(radio('sidebar.punch.tight').disabled).toBe(true);
    expect(radio('sidebar.punch.breathe').disabled).toBe(true);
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
  ])('stands dimmed and says why when %s', (_name, arrange, reason) => {
    arrange();
    render(<SideBarPunch />);
    expect(block().classList.contains('is-unheard')).toBe(true);
    expect(block().title).toBe(reason);
    expect(screen.getByTestId('dial')).toHaveProperty('disabled', true);
    expect(radio('sidebar.punch.tight').disabled).toBe(true);
    // Still in its place: nothing in the strip moves when this changes.
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });
});
