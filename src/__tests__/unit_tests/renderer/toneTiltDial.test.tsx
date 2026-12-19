/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Tone tab's Tilt dial (Ivan, 2026-11-30, from a user's request: one
 * dial that makes a headphone warmer or brighter at once): its own travel,
 * and the two directions written beside it, the one it is turned to lit.
 */

import '@testing-library/jest-dom';
import { render, screen } from '@testing-library/react';
import { TILT_MAX_DB, TONE_MAX_DB } from 'common/tone';
import EqToneTab from 'renderer/eq/EqToneTab';
import ToneTiltEnds from 'renderer/eq/ToneTiltEnds';
import type { TEqPageActions } from 'renderer/eq/useEqPageActions';

// The tab asks whether its layer is switched off, to wake it from a press.
jest.mock('renderer/utils/FluidEqContext', () => ({
  ...jest.requireActual('renderer/utils/FluidEqContext'),
  useFluidEqLayers: () => ({
    bypassed: [],
    refreshState: jest.fn(() => Promise.resolve()),
    setGlobalError: jest.fn(),
  }),
}));

jest.mock('renderer/eq/EqCutKnob', () => ({
  __esModule: true,
  default: () => <span data-cut />,
}));

const actionsWith = (tilt: number): TEqPageActions =>
  ({
    tone: { bass: 2, mid: 0, treble: 0, tilt },
    isToneDisabled: false,
    turnTone: jest.fn(() => Promise.resolve()),
    resetTone: jest.fn(() => Promise.resolve()),
  }) as unknown as TEqPageActions;

const word = (name: string) => screen.getByText(name);

describe('the Tilt dial on the Tone tab', () => {
  it('stands after Treble and turns six decibels either way', () => {
    render(<EqToneTab actions={actionsWith(1.5)} />);
    const dials = screen.getAllByRole('slider');
    expect(dials.map((dial) => dial.getAttribute('aria-label'))).toEqual([
      'Bass',
      'Mid',
      'Treble',
      'Tilt',
    ]);
    const tilt = screen.getByRole('slider', { name: 'Tilt' });
    expect(tilt).toHaveAttribute('aria-valuemin', String(-TILT_MAX_DB));
    expect(tilt).toHaveAttribute('aria-valuemax', String(TILT_MAX_DB));
    expect(tilt).toHaveAttribute('aria-valuenow', '1.5');
    // CONTROL: the other dials keep their own travel.
    expect(screen.getByRole('slider', { name: 'Bass' })).toHaveAttribute(
      'aria-valuemax',
      String(TONE_MAX_DB),
    );
  });

  it('says which way is which, and what it does, on the dial itself', () => {
    render(<EqToneTab actions={actionsWith(0)} />);
    expect(word('Warm')).toBeInTheDocument();
    expect(word('Bright')).toBeInTheDocument();
    expect(
      screen.getByRole('slider', { name: 'Tilt' }).closest('[title]'),
    ).toHaveAttribute('title', expect.stringContaining('700 Hz'));
  });
});

describe('Tilt’s two directions', () => {
  const ends = (value: number) => {
    const { unmount } = render(
      <ToneTiltEnds value={value} isDisabled={false}>
        <span>dial</span>
      </ToneTiltEnds>,
    );
    const lit = [word('Warm'), word('Bright')].map((end) =>
      end.classList.contains('is-lit'),
    );
    unmount();
    return lit;
  };

  it('lights the side the dial is turned to, and neither at zero', () => {
    expect(ends(-0.1)).toEqual([true, false]);
    expect(ends(2)).toEqual([false, true]);
    expect(ends(0)).toEqual([false, false]);
  });

  it('keeps the words from a screen reader, which the dial already tells', () => {
    render(
      <ToneTiltEnds value={0} isDisabled>
        <span>dial</span>
      </ToneTiltEnds>,
    );
    expect(word('Warm')).toHaveAttribute('aria-hidden', 'true');
    expect(word('Bright')).toHaveAttribute('aria-hidden', 'true');
    expect(word('Warm').parentElement).toHaveClass('is-disabled');
  });
});
