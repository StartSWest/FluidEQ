/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A game's own bands and Tone folded into its curve ("One Curve filter",
 * 2026-12-02): the Lab's EQ part is gone, so a game tuned there has its bands
 * moved into the curve the Lab shows. What the engine is told must not move by
 * a single filter — measured here on the writer's own text, every case beside
 * a control that a change of the same kind does show up in it.
 */

import {
  FilterTypeEnum,
  getDefaultState,
  type IFilter,
  type IFiltersMap,
  type IPresetV2,
  type IState,
} from 'common/constants';
import foldGameBands from 'common/dsp/gameCurveFold';
import { GAME_OWN_CURVE_ID } from 'common/dsp/gameCurves';
import { DSP_PRESETS } from 'common/dsp/presets';
import { dspPresetVoicing, dspVoicingPresetId } from 'common/dsp/presetVoicing';
import { stateToString } from 'main/apoRender';

const band = (
  id: string,
  type: FilterTypeEnum,
  frequency: number,
  gain: number,
  quality: number,
  isEnabled?: boolean,
): IFilter => ({
  id,
  type,
  frequency,
  gain,
  quality,
  ...(isEnabled === undefined ? {} : { isEnabled }),
});

const OWN: IFiltersMap = {
  a: band('a', FilterTypeEnum.PK, 120, 4.5, 1.2),
  b: band('b', FilterTypeEnum.PK, 2400, -3.25, 2.1),
  c: band('c', FilterTypeEnum.HSC, 9000, 2, 0.71),
  // A band at 0 dB and one switched off play nothing, and fold to nothing.
  d: band('d', FilterTypeEnum.PK, 500, 0, 1),
  e: band('e', FilterTypeEnum.PK, 700, 6, 1, false),
};

const presetWithCurve = DSP_PRESETS.find(
  (preset) => (preset.curve?.bands.length ?? 0) > 3,
);

const stateOf = (sound: IPresetV2, base: Partial<IState> = {}): IState => ({
  ...getDefaultState(),
  isAutoPreAmpOn: true,
  ...base,
  filters: sound.filters,
  tone: sound.tone,
  voicing: sound.voicing,
  bypassed: sound.bypassed,
  isFlat: sound.isFlat ?? false,
  eqMode: sound.eqMode,
  eqBandQ: sound.eqBandQ,
  mainBandQ: sound.mainBandQ,
});

const soundOf = (overrides: Partial<IPresetV2>): IPresetV2 => ({
  preAmp: 0,
  filters: OWN,
  ...overrides,
});

/** What the engine plays: every filter line, numbering and order aside, and the preamp. */
const played = (state: IState) => {
  const lines = stateToString(state).split('\n\r');
  return {
    filters: lines
      .filter((line) => line.startsWith('Filter'))
      .map((line) => line.replace(/^Filter \d+: /, ''))
      .sort(),
    preAmp: lines.filter((line) => line.startsWith('Preamp')),
  };
};

/** What the engine plays from a sound, and from the same sound folded. */
const beforeAndAfter = (sound: IPresetV2) => {
  const folded = foldGameBands(sound);
  return {
    before: played(stateOf(sound)),
    after: folded ? played(stateOf(folded)) : 'nothing was folded',
  };
};

describe('a game’s own bands folded into its curve', () => {
  it('has a preset with a curve to fold beside', () => {
    expect(presetWithCurve?.curve).toBeDefined();
  });

  it('plays the same with no curve: the bands and the Tone become one', () => {
    const sound = soundOf({ tone: { bass: 3, mid: -1.5, treble: 2, tilt: 1 } });
    const { before, after } = beforeAndAfter(sound);
    expect(after).toEqual(before);
    const folded = foldGameBands(sound);
    expect(dspVoicingPresetId(folded?.voicing)).toBe(GAME_OWN_CURVE_ID);
    expect(Object.keys(folded?.filters ?? {})).not.toContain('a');
    expect(folded?.tone).toEqual({ bass: 0, mid: 0, treble: 0, tilt: 0 });
  });

  it('plays the same beside a preset’s curve turned down on its card', () => {
    if (!presetWithCurve?.curve) {
      return;
    }
    const voicing = {
      ...dspPresetVoicing(presetWithCurve.id, presetWithCurve.curve),
      intensity: 0.6,
    };
    const sound = soundOf({ voicing });
    const { before, after } = beforeAndAfter(sound);
    expect(after).toEqual(before);
    // It stays that preset's curve, and plays at full strength now: the
    // strength is in its gains.
    const folded = foldGameBands(sound);
    expect(dspVoicingPresetId(folded?.voicing)).toBe(presetWithCurve.id);
    expect(folded?.voicing?.intensity).toBe(1);
  });

  it.each([
    [
      'a genre voicing past full strength',
      { voicing: { profileId: 'music', intensity: 1.4 } },
    ],
    [
      'Double',
      { eqMode: 'double', tone: { bass: 2, mid: 0, treble: 0, tilt: 0 } },
    ],
    ['Studio', { eqMode: 'studio' }],
    // Proportional on the bands, the layers as written: the peaks were
    // narrowed by their gain and the curve must hold them narrowed.
    ['the bands’ own Band Q', { mainBandQ: 'proportional', eqBandQ: 'off' }],
    // And the other way round, which the layers would narrow again.
    ['the layers’ Band Q', { mainBandQ: 'off', eqBandQ: 'proportional' }],
    [
      'two Band Qs at once',
      { mainBandQ: 'asymmetric', eqBandQ: 'proportional' },
    ],
  ] as [string, Partial<IPresetV2>][])(
    'plays the same with %s',
    (_, overrides) => {
      const { before, after } = beforeAndAfter(soundOf(overrides));
      expect(after).toEqual(before);
    },
  );

  it('CONTROL: the writer does hear a band’s Q, so the case above can fail', () => {
    const sound = soundOf({ mainBandQ: 'proportional', eqBandQ: 'off' });
    const folded = foldGameBands(sound);
    if (!folded?.voicing) {
      throw new Error('nothing folded');
    }
    // The same fold with every band left at its dial's Q.
    const unshaped = foldGameBands({ ...sound, mainBandQ: 'off' });
    expect(
      played(stateOf({ ...folded, voicing: unshaped?.voicing })),
    ).not.toEqual(played(stateOf(sound)));
  });

  it('CONTROL: a band gone from the curve shows in what is played', () => {
    const sound = soundOf({});
    const folded = foldGameBands(sound);
    const filters = folded?.voicing?.apoOverride?.filters ?? {};
    const [first] = Object.keys(filters);
    const { [first]: dropped, ...rest } = filters;
    expect(dropped).toBeDefined();
    const voicing = folded?.voicing
      ? { ...folded.voicing, apoOverride: { filters: rest } }
      : undefined;
    expect(played(stateOf({ ...sound, filters: {}, voicing }))).not.toEqual(
      played(stateOf(sound)),
    );
  });

  it('folds nothing a switched-off curve held, and plays it switched on', () => {
    if (!presetWithCurve?.curve) {
      return;
    }
    const sound = soundOf({
      voicing: dspPresetVoicing(presetWithCurve.id, presetWithCurve.curve),
      bypassed: ['voicing'],
    });
    {
      const { before, after } = beforeAndAfter(sound);
      expect(after).toEqual(before);
    }
    expect(foldGameBands(sound)?.bypassed ?? []).not.toContain('voicing');
  });

  it('leaves switched-off bands and a switched-off Tone where they are', () => {
    const sound = soundOf({
      tone: { bass: 4, mid: 0, treble: 0, tilt: 0 },
      bypassed: ['eq', 'tone'],
    });
    expect(foldGameBands(sound)).toBeUndefined();
  });

  it('leaves bands under Clear EQ where they are, since they never play', () => {
    expect(foldGameBands(soundOf({ isFlat: true }))).toBeUndefined();
    // CONTROL: the same bands, played, do fold.
    expect(foldGameBands(soundOf({ isFlat: false }))).toBeDefined();
  });

  it('leaves a sampled curve whole and its bands where they play', () => {
    const voicing = {
      profileId: GAME_OWN_CURVE_ID,
      intensity: 1,
      apoOverride: {
        filters: {},
        graphicEq: [
          { frequency: 20, gain: 2 },
          { frequency: 20000, gain: -2 },
        ],
      },
    };
    expect(foldGameBands(soundOf({ voicing }))).toBeUndefined();
  });

  it('has nothing to do for a game with no bands and no Tone', () => {
    expect(foldGameBands(soundOf({ filters: {} }))).toBeUndefined();
  });
});
