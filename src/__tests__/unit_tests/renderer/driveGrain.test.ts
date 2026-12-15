/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Where the graph roughens its curve for Saturation: over the range each
 * drive works on, and nowhere else.
 */
import { FilterTypeEnum } from '../../../common/constants';
import { DSP_DEFAULTS, IEqSettings } from '../../../common/dsp/chain';
import { driveGrainAt, isDriven } from '../../../renderer/dsp/driveGrain';

const eq = (more: Partial<IEqSettings> = {}): IEqSettings => ({
  ...DSP_DEFAULTS.eq,
  enabled: true,
  ...more,
});

const withBand = (
  index: number,
  band: Partial<IEqSettings['bands'][number]>,
): IEqSettings =>
  eq({
    bands: DSP_DEFAULTS.eq.bands.map((one, at) =>
      at === index ? { ...one, ...band } : one,
    ),
  });

describe('the grain Saturation draws on the curve', () => {
  it('is nowhere while nothing drives', () => {
    expect(isDriven(eq())).toBe(false);
    [20, 300, 3000, 18000].forEach((hz) => {
      expect(driveGrainAt(eq(), hz)).toBe(0);
    });
  });

  it('covers the body of the mix for the stage, fading past 6 kHz', () => {
    const stage = eq({ fuzzAmount: 0.6 });
    expect(isDriven(stage)).toBe(true);
    expect(driveGrainAt(stage, 300)).toBeCloseTo(0.6, 6);
    expect(driveGrainAt(stage, 5000)).toBeCloseTo(0.6, 6);
    expect(driveGrainAt(stage, 18000)).toBeLessThan(0.05);
  });

  it('stands over a driven bell and not two octaves off it', () => {
    const bell = withBand(6, {
      type: FilterTypeEnum.PK,
      frequency: 400,
      quality: 1.4,
      drive: 0.8,
    });
    expect(isDriven(bell)).toBe(true);
    expect(driveGrainAt(bell, 400)).toBeCloseTo(0.8, 6);
    expect(driveGrainAt(bell, 1600)).toBeLessThan(0.01);
    expect(driveGrainAt(bell, 100)).toBeLessThan(0.01);
  });

  it('lies under a driven low shelf and over a driven high shelf', () => {
    const low = withBand(1, {
      type: FilterTypeEnum.LSC,
      frequency: 120,
      drive: 0.5,
    });
    expect(driveGrainAt(low, 50)).toBeCloseTo(0.5, 6);
    expect(driveGrainAt(low, 1000)).toBeLessThan(0.01);
    const high = withBand(13, {
      type: FilterTypeEnum.HSC,
      frequency: 8000,
      drive: 0.5,
    });
    expect(driveGrainAt(high, 12000)).toBeCloseTo(0.5, 6);
    expect(driveGrainAt(high, 1000)).toBeLessThan(0.01);
  });

  it('leaves out a band switched off, whatever its dial', () => {
    const off = withBand(6, { frequency: 400, drive: 1, enabled: false });
    expect(isDriven(off)).toBe(false);
    expect(driveGrainAt(off, 400)).toBe(0);
  });
});
