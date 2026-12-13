/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { tunedGameParts } from 'common/gameSoundParts';
import type { IPresetV2 } from 'common/profileTypes';
import {
  GAMING_STAGES,
  gamingStageIsOn,
  gamingStageSection,
} from 'renderer/games/gamingStages';

/**
 * The Gaming Lab's headphone correction, a filter of its own again (Ivan,
 * 2026-12-13: "I think you removed the headset correction feature", "add a
 * new headset correction filter"): listed first among the filters, read
 * as its own part, switched by its layer.
 */

const sound = (change: Partial<IPresetV2> = {}): IPresetV2 =>
  ({
    filters: {},
    ...change,
  }) as IPresetV2;

describe('the headphone correction in the Gaming Lab', () => {
  it('stands first among the filters, before the Curve', () => {
    const filters = GAMING_STAGES.filter(
      ({ group }) => group === 'filters',
    ).map(({ id }) => id);
    expect(filters[0]).toBe('headset');
    expect(filters.indexOf('headset')).toBeLessThan(filters.indexOf('curve'));
    expect(GAMING_STAGES.find(({ id }) => id === 'headset')?.labelKey).toBe(
      'gaming.stage.headset',
    );
    // Its switch is its layer's, never a stage of the rack.
    expect(gamingStageSection('headset')).toBeUndefined();
  });

  it('is lit while a correction plays, and only then', () => {
    const rack = {} as Parameters<typeof gamingStageIsOn>[1];
    const off = { hasBands: false, isCurveOn: false, isHeadsetOn: false };
    expect(gamingStageIsOn('headset', rack, off)).toBe(false);
    expect(
      gamingStageIsOn('headset', rack, { ...off, isHeadsetOn: true }),
    ).toBe(true);
    // The control: the Curve's lamp is its own.
    expect(gamingStageIsOn('curve', rack, { ...off, isHeadsetOn: true })).toBe(
      false,
    );
  });

  it('reads a correction chosen or taken off as its own part tuned, not the curve', () => {
    const origin = sound();
    const withCorrection = sound({
      headphone: { filters: {}, intensity: 1 },
    } as unknown as Partial<IPresetV2>);
    expect(tunedGameParts(withCorrection, origin)).toEqual(['headset']);
    expect(tunedGameParts(origin, withCorrection)).toEqual(['headset']);
    // The control: the game's curve moving is the Curve's part alone.
    const curved = sound({
      voicing: { profileId: 'dsp:fps', intensity: 0.5 },
    } as Partial<IPresetV2>);
    expect(tunedGameParts(curved, origin)).toEqual(['curve']);
  });
});
