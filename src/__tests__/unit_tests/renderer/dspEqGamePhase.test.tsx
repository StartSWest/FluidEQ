/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What Linear says it costs on the DSP EQ page (`DspEqBar.tsx`).
 *
 * Game mode plays the rack's Equaliser in minimum phase whatever was chosen,
 * so there Linear costs nothing: the choice stays where it was, for when Game
 * mode is off again, and says what is playing instead of a delay nobody has.
 */
import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import { DSP_DEFAULTS, IDspSettings } from '../../../common/dsp/chain';
import type { IRackTrebleContext } from '../../../common/dsp/rackTreble';
import en from '../../../common/i18n/en';
import DspEqBar from '../../../renderer/dsp/DspEqBar';

let rackContext: IRackTrebleContext;
let settings: IDspSettings;

jest.mock('../../../renderer/dsp/useRackTreble', () => ({
  __esModule: true,
  default: () => rackContext,
}));
jest.mock('../../../renderer/dsp/store', () => ({
  ...jest.requireActual<object>('../../../renderer/dsp/store'),
  useDspSettings: () => settings,
}));

const linear = (gameMode: boolean, dllVersion: string) => {
  rackContext = { engine: 'fluid', libraryAudible: false, dllVersion };
  settings = { ...DSP_DEFAULTS, gameMode };
  render(
    <DspEqBar
      eq={{ ...DSP_DEFAULTS.eq, phase: 'linear' }}
      sampleRate={48_000}
      onChange={jest.fn()}
      onCommit={jest.fn()}
    />,
  );
  return within(
    screen.getByRole('radiogroup', { name: en['dsp.eqPhase.label'] }),
  ).getByRole('radio', { name: en['dsp.eqPhase.linear'] });
};

const withDelay = en['dsp.eqPhase.linearLatency'].replace('{ms}', '181');

describe('Linear on the DSP EQ page', () => {
  beforeEach(() => localStorage.clear());

  it('says its delay while Game mode is off', () => {
    expect(linear(false, '1.40.0.0')).toHaveAttribute('title', withDelay);
  });

  it('says Minimum is playing in Game mode, and stays chosen', () => {
    const option = linear(true, '1.40.0.0');
    expect(option).toHaveAttribute('title', en['eq.mode.gameMinimum']);
    expect(option).toHaveAttribute('aria-checked', 'true');
  });

  it('still says its delay in Game mode on an engine that keeps it', () => {
    expect(linear(true, '1.39.0.0')).toHaveAttribute('title', withDelay);
  });
});
