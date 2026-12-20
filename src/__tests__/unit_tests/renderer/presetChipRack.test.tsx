/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The Preset chip in the Curves menu is the whole preset: pressed, it takes
 * the preset's rack out with its curve, and pressed again brings both back
 * (Ivan, 2026-12-14: "silencing a preset curve needs to really turn off and
 * on the dsp it was not doing it"). It only bypassed the curve's layer, and
 * the rack went on playing behind a chip drawn switched off.
 */
import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { DSP_DEFAULTS, type IDspSettings } from 'common/dsp/chain';
import { dspPresetSettings } from 'common/dsp/presets';
import type { TApoLayer } from 'common/constants';
import CurvesPicker from 'renderer/components/CurvesPicker';
import { applyDspSettings, readDspSettings } from 'renderer/dsp/store';
import { AudioEngineContext } from 'renderer/utils/audioEngineContext';
import { FluidEqProviderWrapper } from 'renderer/utils/FluidEqContext';
import defaultFluidEqContext from '__tests__/utils/mockFluidEqProvider';

const mockSetLayerBypass = jest.fn();

jest.mock('renderer/dsp/systemChain', () => ({
  sendSystemDspChain: jest.fn(),
}));
jest.mock('renderer/eq/myCurvesStore', () => ({
  ...jest.requireActual('renderer/eq/myCurvesStore'),
  useMyCurves: () => [],
}));
jest.mock('renderer/utils/equalizerApi', () => ({
  ...jest.requireActual('renderer/utils/equalizerApi'),
  setLayerBypass: (...args: unknown[]) => mockSetLayerBypass(...args),
  setVoicing: jest.fn(() => Promise.resolve()),
}));

const POP = dspPresetSettings('pop', DSP_DEFAULTS) as IDspSettings;

const view = (profileId: string, bypassed: TApoLayer[], intensity = 1) => (
  <AudioEngineContext.Provider value="fluid">
    <FluidEqProviderWrapper
      value={{
        ...defaultFluidEqContext,
        voicing: { profileId, intensity, apoOverride: { filters: {} } },
        bypassed,
      }}
    >
      <CurvesPicker />
    </FluidEqProviderWrapper>
  </AudioEngineContext.Provider>
);

/** The chip's own press, with the menu open. */
const pressChip = async (name: string) => {
  if (!screen.queryByRole('menu')) {
    fireEvent.click(screen.getByRole('button', { name: 'Curves' }));
  }
  await act(async () => {
    fireEvent.click(screen.getByTitle(name));
  });
};
const OFF = 'Switch Preset off without removing it';
const ON = 'Switch Preset back on';

beforeEach(() => {
  localStorage.clear();
  mockSetLayerBypass.mockReset();
  mockSetLayerBypass.mockResolvedValue(undefined);
  applyDspSettings(POP);
});

it('takes the preset’s rack out with its curve, and brings both back', async () => {
  const { rerender } = render(view('dsp:pop', []));
  await pressChip(OFF);
  expect(mockSetLayerBypass).toHaveBeenLastCalledWith('voicing', true);
  expect(readDspSettings()).toEqual({ ...POP, enabled: false });

  // What main answers with: the layer is bypassed, and the chip says so.
  rerender(view('dsp:pop', ['voicing']));
  expect(screen.getByTitle(ON)).toHaveAttribute('aria-pressed', 'false');
  await pressChip(ON);
  expect(mockSetLayerBypass).toHaveBeenLastCalledWith('voicing', false);
  expect(readDspSettings()).toEqual(POP);
});

it('leaves off a rack the listener had switched off themselves', async () => {
  applyDspSettings({ ...POP, enabled: false });
  const { rerender } = render(view('dsp:pop', []));
  await pressChip(OFF);
  rerender(view('dsp:pop', ['voicing']));
  await pressChip(ON);
  expect(mockSetLayerBypass).toHaveBeenCalledTimes(2);
  expect(readDspSettings().enabled).toBe(false);
});

it('leaves the rack playing under any other voicing’s chip (positive control)', async () => {
  render(view('music', []));
  await pressChip(OFF);
  expect(mockSetLayerBypass).toHaveBeenLastCalledWith('voicing', true);
  expect(readDspSettings().enabled).toBe(true);
});

it('leaves the rack where it was when the press itself fails', async () => {
  mockSetLayerBypass.mockRejectedValue({ errorCode: 1 });
  render(view('dsp:pop', []));
  await pressChip(OFF);
  expect(readDspSettings().enabled).toBe(true);
});

it('brings the rack back when the strength slider wakes the preset', async () => {
  const { rerender } = render(view('dsp:pop', []));
  await pressChip(OFF);
  rerender(view('dsp:pop', ['voicing'], 0));

  await act(async () => {
    fireEvent.change(screen.getByRole('slider', { name: 'Strength' }), {
      target: { value: '0.5' },
    });
  });
  expect(mockSetLayerBypass).toHaveBeenLastCalledWith('voicing', false);
  expect(readDspSettings()).toEqual(POP);
});

it('takes no rack when the strength is only dragged to zero', async () => {
  render(view('dsp:pop', []));
  fireEvent.click(screen.getByRole('button', { name: 'Curves' }));
  await act(async () => {
    fireEvent.change(screen.getByRole('slider', { name: 'Strength' }), {
      target: { value: '0' },
    });
  });
  expect(mockSetLayerBypass).toHaveBeenLastCalledWith('voicing', true);
  expect(readDspSettings().enabled).toBe(true);
});
