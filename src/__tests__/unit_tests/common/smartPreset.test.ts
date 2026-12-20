/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { FilterTypeEnum } from '../../../common/constants';
import {
  DSP_DEFAULTS,
  clampDspSettings,
  type IDspSettings,
  type IEqSettings,
} from '../../../common/dsp/chain';
import {
  DSP_PRESETS,
  dspPresetCurve,
  dspPresetSettings,
} from '../../../common/dsp/presets';
import {
  SOUND_BAND_HZ,
  SOUND_DRAFT_ID,
  type ISoundFigures,
} from '../../../common/soundChat/soundChat';
import {
  SOUND_BAND_REACH_DB,
  SOUND_CURVE_BANDS_MAX,
} from '../../../common/soundChat/soundDraft';
import {
  SMART_LEAST_AGREEMENT,
  SMART_SLOPE_DB_PER_DECADE,
  smartAgreement,
  smartBalance,
  smartDeviation,
} from '../../../common/smartPreset/smartBalance';
import {
  SMART_COMPROMISE_DB,
  SMART_MOST_CUT_DB,
  SMART_MOST_LIFT_DB,
  buildSmartPreset,
  smartNeutralStart,
  smartProfile,
  smartTrimAfter,
  type ISmartPresetAsk,
} from '../../../common/smartPreset/smartPreset';
import { curveGainDb } from '../../../renderer/dsp/genreNotesModel';

/** A record on the balance, moved by `off(hz)` decibels. */
const spectrum = (off: (hz: number) => number = () => 0): number[] =>
  SOUND_BAND_HZ.map(
    (hz) => -30 + SMART_SLOPE_DB_PER_DECADE * Math.log10(hz) + off(hz),
  );

const figures = (
  off?: (hz: number) => number,
  more: Partial<ISoundFigures> = {},
): ISoundFigures => ({
  seconds: 60,
  spectrumDb: spectrum(off),
  integratedLufs: -12,
  truePeakDbtp: -0.5,
  crestDb: 11.5,
  sideDb: -14,
  ...more,
});

const current: IDspSettings = clampDspSettings(DSP_DEFAULTS);

const genre = (id: string): ISmartPresetAsk['start'] => {
  const settings = dspPresetSettings(id, current);
  if (!settings) {
    throw new Error(`No genre preset ${id}`);
  }
  return { settings, curve: dspPresetCurve(id) };
};

const none = (): ISmartPresetAsk['start'] => {
  const settings = dspPresetSettings('empty', current);
  if (!settings) {
    throw new Error('No empty chain');
  }
  return { settings: smartNeutralStart(settings) };
};

const made = (ask: Partial<ISmartPresetAsk> & { figures: ISoundFigures }) =>
  buildSmartPreset({
    current,
    start: none(),
    gainAt: curveGainDb,
    ...ask,
  });

/** What a preset's curve does more than its start's, at a frequency. */
const moved = (preset: ReturnType<typeof made>, hz: number): number =>
  (preset.curve ? curveGainDb(preset.curve, hz) : 0) -
  (preset.from.curve ? curveGainDb(preset.from.curve, hz) : 0);

const BASSY = (hz: number) => (hz <= 125 ? 5 : 0);
const DULL = (hz: number) => (hz >= 5_000 ? -6 : 0);
const HARSH = (hz: number) => (hz >= 5_000 ? 6 : 0);

describe("where a record stands against Smart correction's balance", () => {
  it('reads a record on the balance as on it', () => {
    const balance = smartBalance(spectrum());
    expect(balance).toBeDefined();
    balance?.deviationDb.forEach((value) =>
      expect(Math.abs(value)).toBeLessThan(0.05),
    );
  });

  it('reads too much top as too much top, and the control as none', () => {
    expect(
      smartDeviation(smartBalance(spectrum(HARSH)), 6_300, 12_500),
    ).toBeGreaterThan(4);
    expect(smartDeviation(smartBalance(spectrum()), 6_300, 12_500)).toBeCloseTo(
      0,
      1,
    );
  });

  it('is a matter of tone, never of level', () => {
    const quiet = smartBalance(spectrum(BASSY).map((value) => value - 14));
    expect(quiet?.deviationDb).toEqual(
      smartBalance(spectrum(BASSY))?.deviationDb.map((value) =>
        expect.closeTo(value, 6),
      ),
    );
  });

  it("does not judge a record's own roll-off under 50 Hz or over 12.5 kHz", () => {
    const rolled = spectrum((hz) => (hz < 45 || hz > 14_000 ? -40 : 0));
    const balance = smartBalance(rolled);
    const outside = SOUND_BAND_HZ.map((_, band) => band).filter(
      (band) => SOUND_BAND_HZ[band] < 45 || SOUND_BAND_HZ[band] > 14_000,
    );
    expect(outside.length).toBeGreaterThan(4);
    expect(outside.map((band) => balance?.judged[band])).toEqual(
      outside.map(() => false),
    );
    expect(outside.map((band) => balance?.deviationDb[band])).toEqual(
      outside.map(() => 0),
    );
    // The control: the same fall inside the judged stretch is read.
    const inside = smartBalance(spectrum((hz) => (hz < 90 ? -40 : 0)));
    expect(smartDeviation(inside, 50, 63)).toBeLessThan(-10);
  });

  it('answers nothing for silence', () => {
    expect(smartBalance(SOUND_BAND_HZ.map(() => -120))).toBeUndefined();
  });

  it("counts an album's songs as agreeing only where they do", () => {
    const one = figures();
    const quieter = figures(() => -9);
    // Louder or quieter is not a disagreement.
    expect(smartAgreement([one, quieter])).toEqual(SOUND_BAND_HZ.map(() => 1));
    const apart = smartAgreement([one, figures((hz) => (hz <= 100 ? 14 : 0))]);
    expect(apart[SOUND_BAND_HZ.findIndex((hz) => hz > 60)]).toBe(
      SMART_LEAST_AGREEMENT,
    );
    expect(apart[SOUND_BAND_HZ.findIndex((hz) => hz > 2_000)]).toBeGreaterThan(
      0.8,
    );
    expect(smartAgreement(undefined)).toEqual(SOUND_BAND_HZ.map(() => 1));
  });
});

describe('the curve of a Smart EQ preset', () => {
  it("leaves the genre's curve alone for a record on the balance", () => {
    const preset = made({ figures: figures(), start: genre('funk') });
    expect(preset.curve).toEqual(dspPresetCurve('funk'));
    expect(preset.bandWhys.filter(Boolean)).toEqual([]);
  });

  it('takes down a bottom the record has too much of, and says why', () => {
    const preset = made({ figures: figures(BASSY), start: genre('funk') });
    expect(moved(preset, 63)).toBeLessThan(-1);
    expect(moved(preset, 63)).toBeGreaterThan(-SMART_MOST_CUT_DB - 0.5);
    expect(Math.abs(moved(preset, 2_000))).toBeLessThan(0.8);
    expect(preset.bandWhys.filter(Boolean)).toContainEqual({
      code: 'excess',
      db: expect.any(Number) as number,
    });
    // The control: the same genre on a balanced record moves nothing there.
    expect(moved(made({ figures: figures(), start: genre('funk') }), 63)).toBe(
      0,
    );
  });

  it('goes part of the way, never all of it', () => {
    const preset = made({ figures: figures(BASSY) });
    // 5 dB too much: taken down, by less than the 5.
    expect(moved(preset, 63)).toBeLessThan(-1.5);
    expect(moved(preset, 63)).toBeGreaterThan(-4);
  });

  it('cuts 4 dB at most and lifts 3, however far a record is out', () => {
    const cut = made({ figures: figures((hz) => (hz >= 5_000 ? 25 : 0)) });
    const lift = made({ figures: figures((hz) => (hz >= 5_000 ? -25 : 0)) });
    SOUND_BAND_HZ.filter((hz) => hz >= 40 && hz <= 16_000).forEach((hz) => {
      expect(moved(cut, hz)).toBeGreaterThan(-SMART_MOST_CUT_DB - 0.6);
      expect(moved(lift, hz)).toBeLessThan(SMART_MOST_LIFT_DB + 0.6);
    });
    // And the limits bite: both were asked for far more.
    expect(moved(cut, 10_000)).toBeLessThan(-3);
    expect(moved(lift, 10_000)).toBeGreaterThan(2);
  });

  it('prefers a cut to a lift of the same size', () => {
    const cut = moved(made({ figures: figures(HARSH) }), 10_000);
    const lift = moved(made({ figures: figures(DULL) }), 10_000);
    expect(-cut).toBeGreaterThan(lift);
    expect(lift).toBeGreaterThan(1);
  });

  it("halves a correction that goes against the genre's own lean", () => {
    const leaning: IEqSettings = {
      ...DSP_DEFAULTS.eq,
      enabled: true,
      presetId: '',
      model: 'clean',
      bands: [
        {
          enabled: true,
          type: FilterTypeEnum.LSC,
          frequency: 80,
          gainDb: 3,
          quality: 0.7,
          dynamic: false,
          thresholdDb: -24,
        },
      ],
    };
    const against = made({
      figures: figures(BASSY),
      start: { ...none(), curve: leaning },
    });
    // The control: the same record with no curve leaning the other way.
    const alone = made({ figures: figures(BASSY) });
    expect(moved(against, 50)).toBeLessThan(-0.5);
    expect(moved(against, 50)).toBeGreaterThan(moved(alone, 50) * 0.7);
  });

  it("corrects less where an album's songs disagree", () => {
    const album = figures(BASSY);
    const agreeing = made({ figures: album, songs: [album, album] });
    const apart = made({
      figures: album,
      songs: [figures(), figures((hz) => (hz <= 125 ? 14 : 0))],
    });
    expect(Math.abs(moved(apart, 63))).toBeLessThan(
      Math.abs(moved(agreeing, 63)) * 0.6,
    );
    expect(apart.compromiseDb).toBeGreaterThan(SMART_COMPROMISE_DB);
    expect(agreeing.compromiseDb).toBeUndefined();
  });

  it("keeps the start's curve where too little was heard to judge", () => {
    const preset = made({
      figures: figures(undefined, {
        spectrumDb: SOUND_BAND_HZ.map(() => -120),
      }),
      start: genre('funk'),
    });
    expect(preset.unjudged).toBe(true);
    expect(preset.curve).toEqual(dspPresetCurve('funk'));
    expect(made({ figures: figures(BASSY) }).unjudged).toBe(false);
  });

  it('never brings more bands than the Curve takes, nor moves one past its reach', () => {
    const worst = figures((hz) => 12 * Math.sin(Math.log2(hz / 20) * 2.2));
    DSP_PRESETS.filter((preset) => preset.group === 'genre').forEach(
      (preset) => {
        const { curve } = made({ figures: worst, start: genre(preset.id) });
        const bands = curve?.bands ?? [];
        expect(bands.length).toBeLessThanOrEqual(
          Math.max(SOUND_CURVE_BANDS_MAX, preset.curve?.bands.length ?? 0),
        );
        bands.forEach((band) =>
          expect(Math.abs(band.gainDb)).toBeLessThanOrEqual(
            SOUND_BAND_REACH_DB,
          ),
        );
      },
    );
  });

  it('gives the same preset for the same record, every time', () => {
    const ask = { figures: figures(HARSH), start: genre('rock') };
    expect(made(ask)).toEqual(made(ask));
  });
});

describe('the retouches', () => {
  const plain = made({ figures: figures(BASSY) });

  it('Brighter lifts the top over the same preset without it', () => {
    const preset = made({
      figures: figures(BASSY),
      retouch: { tone: 'brighter' },
    });
    expect(moved(preset, 10_000) - moved(plain, 10_000)).toBeGreaterThan(1);
    expect(Math.abs(moved(preset, 100) - moved(plain, 100))).toBeLessThan(0.6);
    expect(preset.bandWhys).toContainEqual({
      code: 'retouch',
      which: 'brighter',
    });
  });

  it('Warmer takes from the top and gives to the bottom', () => {
    const preset = made({
      figures: figures(BASSY),
      retouch: { tone: 'warmer' },
    });
    expect(moved(preset, 8_000) - moved(plain, 8_000)).toBeLessThan(-0.7);
    expect(moved(preset, 125) - moved(plain, 125)).toBeGreaterThan(0.5);
  });

  it('More bass and Less bass move the bottom opposite ways, and little else', () => {
    const more = made({ figures: figures(), retouch: { bass: 'moreBass' } });
    const less = made({ figures: figures(), retouch: { bass: 'lessBass' } });
    expect(moved(more, 63)).toBeGreaterThan(1.3);
    expect(moved(less, 63)).toBeLessThan(-1.3);
    expect(Math.abs(moved(more, 3_000))).toBeLessThan(0.5);
    expect(Math.abs(moved(less, 3_000))).toBeLessThan(0.5);
  });

  it('Gentler corrects less than the preset, and Stronger more', () => {
    // 3 dB too much: far enough inside the limits that neither bites.
    const record = figures((hz) => (hz <= 125 ? 3 : 0));
    const usual = Math.abs(moved(made({ figures: record }), 63));
    const at = (strength: 'gentler' | 'stronger') =>
      Math.abs(moved(made({ figures: record, retouch: { strength } }), 63));
    expect(usual).toBeGreaterThan(0.8);
    expect(at('gentler')).toBeLessThan(usual * 0.75);
    expect(at('stronger')).toBeGreaterThan(usual * 1.15);
  });
});

/**
 * The knob EQ in a Smart EQ preset (`smartTexture.ts`): a retouch's
 * character on its Texture, and the measured rules still taking away.
 */
describe('the knob EQ of a Smart EQ preset', () => {
  const texture = (ask: Parameters<typeof made>[0]) =>
    made(ask).settings.knobEq;

  it('stays off without a retouch, however the record measures', () => {
    [figures(), figures(DULL), figures(BASSY), figures(HARSH)].forEach(
      (record) => {
        const preset = made({ figures: record });
        expect(preset.settings.knobEq.enabled).toBe(false);
        expect(preset.filterWhys.knobEq).toBeUndefined();
      },
    );
  });

  it.each([
    ['warmer', { tone: 'warmer' }, 'valve', 0.3],
    ['brighter', { tone: 'brighter' }, 'silk', 0.3],
    ['moreBass', { bass: 'moreBass' }, 'iron', 0.4],
  ] as const)(
    'gives %s its texture, and says it was asked for',
    (which, retouch, voice, amount) => {
      const preset = made({ figures: figures(), retouch });
      expect(preset.settings.knobEq).toEqual({
        ...smartNeutralStart(DSP_DEFAULTS).knobEq,
        enabled: true,
        presetId: '',
        isolate: false,
        voice,
        texture: amount,
      });
      expect(preset.filterWhys.knobEq).toEqual({ code: 'retouch', which });
    },
  );

  it('leaves the ranges flat: tone goes in the Curve', () => {
    const knobEq = texture({ figures: figures(), retouch: { tone: 'warmer' } });
    [knobEq.bass, knobEq.mid, knobEq.treble].forEach((range) =>
      expect(range.gainDb).toBe(0),
    );
  });

  it('adds no Silk to a top that is bright already', () => {
    expect(
      texture({ figures: figures(HARSH), retouch: { tone: 'brighter' } })
        .enabled,
    ).toBe(false);
    // Control: the same press on a record that is not bright.
    expect(
      texture({ figures: figures(DULL), retouch: { tone: 'brighter' } }).voice,
    ).toBe('silk');
  });

  it('adds no Iron under a bottom that is deep already', () => {
    expect(
      texture({ figures: figures(BASSY), retouch: { bass: 'moreBass' } })
        .enabled,
    ).toBe(false);
  });

  it('plays one voice: the tone’s before the bass’s, which takes its place when the tone’s is held', () => {
    const both = { tone: 'brighter', bass: 'moreBass' } as const;
    expect(texture({ figures: figures(), retouch: both }).voice).toBe('silk');
    const held = made({ figures: figures(HARSH), retouch: both });
    expect(held.settings.knobEq.voice).toBe('iron');
    expect(held.filterWhys.knobEq).toEqual({
      code: 'retouch',
      which: 'moreBass',
    });
    expect(
      texture({
        figures: figures(),
        retouch: { tone: 'warmer', bass: 'moreBass' },
      }).voice,
    ).toBe('valve');
  });

  it('asks nothing of it for Less bass, Gentler or Stronger', () => {
    expect(
      texture({ figures: figures(), retouch: { bass: 'lessBass' } }).enabled,
    ).toBe(false);
    expect(
      texture({ figures: figures(), retouch: { strength: 'stronger' } })
        .enabled,
    ).toBe(false);
  });
});

describe('the rack of a Smart EQ preset', () => {
  const withFilter = (
    filter: 'exciter' | 'bassForge' | 'deEsser',
    on: boolean,
  ): string => {
    const found = DSP_PRESETS.find(
      (preset) =>
        preset.group === 'genre' && preset.settings[filter].enabled === on,
    );
    if (!found) {
      throw new Error(`No genre with ${filter} ${on ? 'on' : 'off'}`);
    }
    return found.id;
  };

  it("keeps what is the listener's own, and takes the filters from the genre", () => {
    const mine: IDspSettings = clampDspSettings({
      ...current,
      master: { ...current.master, enabled: true, outputTrimDb: -3 },
      normalizer: { ...current.normalizer, enabled: true },
      room: { ...current.room, enabled: true },
    });
    const start = genre('funk');
    const { settings } = made({ figures: figures(), start, current: mine });
    expect(settings.master).toEqual(mine.master);
    expect(settings.normalizer).toEqual(mine.normalizer);
    expect(settings.room).toEqual(mine.room);
    expect(settings.maximizer).toEqual(start.settings.maximizer);
    expect(settings.bassPunch).toEqual(start.settings.bassPunch);
    expect(settings.enabled).toBe(true);
  });

  it('widens nothing more of a record that is wide already', () => {
    const start = genre('funk');
    // Funk narrows the bass and opens the top a little.
    expect(start.settings.dimension.highWidth).toBeGreaterThan(1);
    const wide = made({ figures: figures(undefined, { sideDb: -5 }), start });
    expect(wide.settings.dimension.highWidth).toBe(1);
    expect(wide.settings.dimension.decorrelation).toBe(0);
    expect(wide.settings.dimension.lowWidth).toBe(
      start.settings.dimension.lowWidth,
    );
    expect(wide.settings.dimension.enabled).toBe(true);
    expect(wide.filterWhys.dimension).toEqual({ code: 'wide', db: 5 });
    // The control: an ordinary mix keeps the genre's width.
    const ordinary = made({
      figures: figures(undefined, { sideDb: -14 }),
      start,
    });
    expect(ordinary.settings.dimension).toEqual(start.settings.dimension);
    expect(ordinary.filterWhys.dimension).toBeUndefined();
  });

  it('switches Dimension off where widening was all it did', () => {
    const start = genre('funk');
    start.settings = {
      ...start.settings,
      dimension: { ...start.settings.dimension, lowWidth: 1, midWidth: 1.2 },
    };
    const wide = made({ figures: figures(undefined, { sideDb: -5 }), start });
    expect(wide.settings.dimension.enabled).toBe(false);
  });

  it('adds no harmonics to a top that is bright already', () => {
    const start = genre(withFilter('exciter', true));
    expect(
      made({ figures: figures(HARSH), start }).settings.exciter.enabled,
    ).toBe(false);
    expect(
      made({ figures: figures(HARSH), start }).filterWhys.exciter,
    ).toMatchObject({ code: 'bright' });
    // The control: the same genre keeps its Exciter on a balanced record.
    expect(made({ figures: figures(), start }).settings.exciter.enabled).toBe(
      true,
    );
  });

  it('never switches on a filter the genre keeps off, however dull the record', () => {
    const veryDull = figures(
      (hz) => (hz >= 3_000 ? -15 : 0) + (hz <= 100 ? -15 : 0),
    );
    const noExciter = made({
      figures: veryDull,
      start: genre(withFilter('exciter', false)),
    });
    expect(noExciter.settings.exciter.enabled).toBe(false);
    const noForge = made({
      figures: veryDull,
      start: genre(withFilter('bassForge', false)),
    });
    expect(noForge.settings.bassForge.enabled).toBe(false);
    expect(made({ figures: veryDull }).settings.exciter.enabled).toBe(false);
  });

  it('generates no bass under a bottom that is deep already', () => {
    const start = genre(withFilter('bassForge', true));
    const deep = figures((hz) => (hz <= 90 ? 6 : 0));
    expect(made({ figures: deep, start }).settings.bassForge.enabled).toBe(
      false,
    );
    expect(made({ figures: figures(), start }).settings.bassForge.enabled).toBe(
      true,
    );
  });

  it('switches the De-esser on for an S region that stands out, gently', () => {
    const start = genre(withFilter('deEsser', false));
    const sibilant = figures((hz) => (hz >= 4_500 && hz <= 9_000 ? 9 : 0));
    const preset = made({ figures: sibilant, start });
    expect(preset.settings.deEsser.enabled).toBe(true);
    expect(preset.settings.deEsser.presetId).toBe('gentle');
    expect(preset.filterWhys.deEsser).toMatchObject({ code: 'sibilant' });
    // The control: a little more top than balance is not sibilance.
    const bright = figures((hz) => (hz >= 4_500 && hz <= 9_000 ? 3 : 0));
    expect(made({ figures: bright, start }).settings.deEsser.enabled).toBe(
      false,
    );
  });
});

describe('the check', () => {
  it('asks nothing of a preset inside both limits', () => {
    expect(
      smartTrimAfter(undefined, [
        { truePeakDbtp: -1.2, againstBeforeLu: 0.4 },
        { truePeakDbtp: -1.0, againstBeforeLu: -0.9 },
      ]),
    ).toBeUndefined();
    expect(smartTrimAfter(undefined, [])).toBeUndefined();
  });

  it('takes a louder preset back at the Drive, by what it was over', () => {
    expect(
      smartTrimAfter(undefined, [{ truePeakDbtp: -1.2, againstBeforeLu: 1.6 }]),
    ).toEqual({ driveDb: -1.6, ceilingDb: 0, wasLu: 1.6 });
    // A second round adds to the first, and still says the first figure.
    expect(
      smartTrimAfter({ driveDb: -1.6, ceilingDb: 0, wasLu: 1.6 }, [
        { truePeakDbtp: -1.2, againstBeforeLu: 1.2 },
      ]),
    ).toEqual({ driveDb: -2.8, ceilingDb: 0, wasLu: 1.6 });
  });

  it('gives a quieter preset its level back', () => {
    expect(
      smartTrimAfter(undefined, [{ truePeakDbtp: -3, againstBeforeLu: -2.5 }]),
    ).toMatchObject({ driveDb: 2.5 });
  });

  it('lowers the ceiling under a peak over the limit', () => {
    expect(
      smartTrimAfter(undefined, [{ truePeakDbtp: -0.3, againstBeforeLu: 0.2 }]),
    ).toEqual({ driveDb: 0, ceilingDb: -0.8, wasDbtp: -0.3 });
  });

  it('does not chase a level one song is over and another as far under', () => {
    expect(
      smartTrimAfter(undefined, [
        { truePeakDbtp: -1.5, againstBeforeLu: 1.5 },
        { truePeakDbtp: -1.5, againstBeforeLu: -1.5 },
      ]),
    ).toBeUndefined();
  });

  it('is applied at the Maximizer, with its reason', () => {
    const start = genre('funk');
    const preset = made({
      figures: figures(),
      start,
      trim: { driveDb: -1.6, ceilingDb: -0.5, wasLu: 1.6 },
    });
    expect(preset.settings.maximizer.driveDb).toBeCloseTo(
      start.settings.maximizer.driveDb - 1.6,
      6,
    );
    expect(preset.settings.maximizer.ceilingDb).toBeCloseTo(
      start.settings.maximizer.ceilingDb - 0.5,
      6,
    );
    expect(preset.filterWhys.maximizer).toEqual({ code: 'level', lu: 1.6 });
    // The control: no trim, the genre's own Maximizer.
    expect(made({ figures: figures(), start }).settings.maximizer).toEqual(
      start.settings.maximizer,
    );
  });
});

describe('a Smart EQ preset as a draft', () => {
  it('is the draft preset, clamped and named', () => {
    const preset = made({ figures: figures(BASSY), start: genre('funk') });
    const profile = smartProfile(
      { ...preset, settings: { ...preset.settings, modifiedFrom: 'funk' } },
      '  A name that is far too long to stand on a card of the chat  ',
    );
    expect(profile.settings.presetId).toBe(SOUND_DRAFT_ID);
    expect(profile.settings.modifiedFrom).toBeUndefined();
    expect(profile.name.length).toBeLessThanOrEqual(40);
    expect(profile.curve?.enabled).toBe(true);
    expect(profile.tunedFrom).toBeUndefined();
  });
});
