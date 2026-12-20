/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which rows of the DSP rail are in reach. The Curve and the headset
 * correction are the main EQ's and play with the rack off, so they stay live
 * when the filters do not; with FluidEQ switched off or its engine not
 * running nothing plays, and they go with the rest (Ivan, 2026-12-14: "this
 * two also needs to be disabled if system engine is off").
 */

import '@testing-library/jest-dom';
import { render, screen, within } from '@testing-library/react';
import DspSideTabs from '../../../renderer/dsp/DspSideTabs';
import {
  DSP_HEADSET_SECTIONS,
  DSP_LEVEL_SECTIONS,
  DSP_OUTPUT_SECTIONS,
  DSP_PLAYBACK_SECTIONS,
  DSP_SECTIONS,
  type TDspSection,
} from '../../../renderer/dsp/sections';

const ENABLED = Object.fromEntries(
  [
    ...DSP_LEVEL_SECTIONS,
    ...DSP_HEADSET_SECTIONS,
    ...DSP_SECTIONS,
    ...DSP_OUTPUT_SECTIONS,
    ...DSP_PLAYBACK_SECTIONS,
  ].map(({ id }) => [id, true]),
) as Record<TDspSection, boolean>;

const renderRail = (reach: {
  filtersDisabled: boolean;
  eqLayersDisabled: boolean;
}) =>
  render(
    <DspSideTabs
      active="eq"
      onSelect={() => undefined}
      onToggle={() => undefined}
      enabled={ENABLED}
      changed={[]}
      playbackDisabled={false}
      filtersDisabled={reach.filtersDisabled}
      eqLayersDisabled={reach.eqLayersDisabled}
    />,
  );

const rail = () => within(screen.getByRole('navigation', { name: 'DSP' }));
const row = (name: string) => rail().getByRole('button', { name });
const rowSwitch = (name: string) =>
  rail().getByRole('checkbox', { name: `Turn ${name} off` });

const EQ_LAYERS = ['Curve', 'Headset correction'];

describe('the DSP rail, by what is playing', () => {
  it('keeps the main EQ’s layers in reach while only the rack is off', () => {
    renderRail({ filtersDisabled: true, eqLayersDisabled: false });
    EQ_LAYERS.forEach((name) => {
      expect(row(name)).toBeEnabled();
      expect(rowSwitch(name)).toBeEnabled();
    });
    // POSITIVE CONTROL: the rack's own filters are out of reach here.
    expect(row('Equaliser')).toBeDisabled();
    expect(rowSwitch('Equaliser')).toBeDisabled();
  });

  it('takes them out of reach with the rest while nothing plays at all', () => {
    renderRail({ filtersDisabled: true, eqLayersDisabled: true });
    [...EQ_LAYERS, 'Equaliser'].forEach((name) => {
      expect(row(name)).toBeDisabled();
      expect(rowSwitch(name)).toBeDisabled();
    });
  });
});
