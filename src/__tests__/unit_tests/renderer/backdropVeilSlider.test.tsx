/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Transparency is live whenever a Plus visualizer is chosen, the only look
 * with a picture to show through the panes, and dimmed with a standard one
 * (Ivan, 2026-11-16: "instead of having a backdrop mode is just transparency
 * and blur"). The window's colour mode no longer decides it: there is no
 * Backdrop mode, and the full app's Backdrop was taken out the same day, so
 * what is left is the amp's glass.
 */

import '@testing-library/jest-dom';
import { act, cleanup, render, screen } from '@testing-library/react';
import BackdropVeilSlider from '../../../renderer/graph/BackdropVeilSlider';
import {
  applyBackdropVeilScope,
  BACKDROP_VEIL_OFF,
  setBackdropVeil,
} from '../../../renderer/utils/backdropVeil';

const state = { lookId: 'premium:bloom' };

jest.mock('../../../renderer/utils/graphStyle', () => ({
  useSelectedLookId: () => state.lookId,
}));
jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}));

const slider = () => {
  render(<BackdropVeilSlider />);
  return screen.getByRole('slider', { name: 'graph.backdropVeil' });
};

beforeEach(() => {
  window.localStorage.clear();
  state.lookId = 'premium:bloom';
});

describe('the Transparency slider', () => {
  it('is live with a Plus visualizer, whatever the window’s colours', () => {
    window.localStorage.setItem('fluideq.sceneTintMode', 'pulse');
    expect(slider()).toBeEnabled();
  });

  it('goes all the way to 0, the amp’s with the app’s', () => {
    // It stopped at 5 in the amp, where the scene’s lower half still showed
    // through the keys (Ivan, 2026-12-10).
    expect(slider()).toHaveAttribute('min', '0');
    cleanup();
    act(() => applyBackdropVeilScope('player'));
    expect(slider()).toHaveAttribute('min', '0');
    act(() => setBackdropVeil(BACKDROP_VEIL_OFF));
    expect(screen.getByRole('slider')).toHaveValue('0');
    expect(window.localStorage.getItem('fluideq.backdropVeil.player')).toBe(
      '100',
    );
    act(() => applyBackdropVeilScope('app'));
  });

  // The control: nothing behind the panes to see through to.
  it('is off with a standard visualizer', () => {
    state.lookId = 'look:signal';
    expect(slider()).toBeDisabled();
  });
});
