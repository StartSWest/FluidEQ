/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Normalizer, the Crossfade and the Master are the listener's and no
 * preset's (Ivan, 2026-12-06: "why normalizer and crossfade keep disabling
 * ... and master, those are independent of presets"). Switched on while a
 * song's rack was lent, they were heard, never written down, and came back
 * off when the loan ended and at every reload.
 */

import { DSP_DEFAULTS, type IDspSettings } from 'common/dsp/chain';
import withListenerStages from 'renderer/dsp/listenerStages';
import {
  applyDspSettings,
  endDspLoan,
  lendDspSettings,
  readDspSettings,
} from 'renderer/dsp/store';

const own: IDspSettings = {
  ...DSP_DEFAULTS,
  normalizer: { ...DSP_DEFAULTS.normalizer, mode: 'off' },
  crossfade: { ...DSP_DEFAULTS.crossfade, enabled: false },
  master: { ...DSP_DEFAULTS.master, enabled: false },
};

/** A song's rack: another preset, its own EQ switched the other way. */
const songRack: IDspSettings = {
  ...own,
  eq: { ...own.eq, enabled: !own.eq.enabled },
};

const switchedOn = (rack: IDspSettings): IDspSettings => ({
  ...rack,
  normalizer: { ...rack.normalizer, mode: 'loudness' },
  crossfade: { ...rack.crossfade, enabled: true },
  master: { ...rack.master, enabled: true },
});

describe('the listener’s own stages', () => {
  it('take the listener stages from one rack and leave the rest of the other', () => {
    const from = switchedOn(own);
    const kept = withListenerStages(songRack, from);
    expect(kept.normalizer).toEqual(from.normalizer);
    expect(kept.crossfade).toEqual(from.crossfade);
    expect(kept.master).toEqual(from.master);
    expect(kept.surround).toEqual(from.surround);
    expect(kept.eq.treble).toBe(from.eq.treble);
    // The preset's own parts stay the preset's.
    expect(kept.eq.enabled).toBe(songRack.eq.enabled);
  });

  it('switched on under a lent rack, survive the loan’s end', () => {
    applyDspSettings(own);
    lendDspSettings(songRack);
    applyDspSettings(switchedOn(readDspSettings()));
    endDspLoan(true);
    const after = readDspSettings();
    expect(after.normalizer.mode).toBe('loudness');
    expect(after.crossfade.enabled).toBe(true);
    expect(after.master.enabled).toBe(true);
    // The control: the song's own EQ switch, a preset's part, goes back to
    // the listener's with the loan.
    expect(after.eq.enabled).toBe(own.eq.enabled);
  });
});
