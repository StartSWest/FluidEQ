/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The knob EQ, the rack's three-range equaliser with a sound texture (engine
 * 1.34): its stored settings, its trailer on the rack's line, the line an
 * older engine is given, and its profiles.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { FilterTypeEnum } from '../../../common/constants';
import {
  clampDspSettings,
  DSP_DEFAULTS,
  IDspSettings,
} from '../../../common/dsp/chain';
import {
  appendPresetTone,
  chainWireLength,
  encodeChainSettings,
  hasDynamics,
  hasKnobEq,
  hasPresetTone,
  isChainWirePayload,
  legacyChainWithoutInactiveRoom,
  withoutKnobEq,
} from '../../../common/dsp/chainWire';
import { DYNAMICS_DEFAULTS } from '../../../common/dsp/dynamicsStage';
import { engineReadsOf, lineForEngine } from '../../../common/dsp/engineLine';
import {
  KNOB_EQ_PRESETS,
  knobEqSettingsOf,
} from '../../../common/dsp/knobEqPresets';
import {
  clampKnobEqSettings,
  IKnobEqSettings,
  KNOB_EQ_DEFAULTS,
  KNOB_EQ_LIMITS,
  KNOB_EQ_RANGES,
  KNOB_EQ_SWEEPS,
  KNOB_EQ_VOICES,
} from '../../../common/dsp/knobEqStage';
import {
  CHAIN_KNOB_EQ_TAG,
  CHAIN_KNOB_EQ_TRAILER,
} from '../../../common/dsp/knobEqWire';
import {
  ENGINE_KNOB_EQ_SINCE,
  engineRunsKnobEq,
} from '../../../common/engineHealth';

/** Each range unlike any other, so a value read from the wrong place shows. */
const TUNED: IKnobEqSettings = {
  enabled: true,
  presetId: '',
  bass: { gainDb: 4.5, frequencyHz: 90, focus: 0.3 },
  mid: { gainDb: -2.5, frequencyHz: 1800, focus: 0.65 },
  treble: { gainDb: 3.5, frequencyHz: 9500, focus: 0.15 },
  texture: 0.4,
  voice: 'tape',
};

const rack = (more: Partial<IDspSettings> = {}): IDspSettings =>
  clampDspSettings({ ...DSP_DEFAULTS, enabled: true, ...more });

const tone = {
  matched: true,
  bands: [
    { type: FilterTypeEnum.PK, frequency: 3150, gain: 2.8, quality: 1.4 },
  ],
};

describe('a stored knob EQ read back', () => {
  it('reads a rack saved before the stage as one with it off, flat and clean', () => {
    expect(clampKnobEqSettings(undefined)).toEqual(KNOB_EQ_DEFAULTS);
    expect(clampDspSettings({ enabled: true }).knobEq).toEqual(
      KNOB_EQ_DEFAULTS,
    );
    expect(KNOB_EQ_DEFAULTS.enabled).toBe(false);
    expect(KNOB_EQ_DEFAULTS.texture).toBe(0);
    KNOB_EQ_RANGES.forEach((range) => {
      expect(KNOB_EQ_DEFAULTS[range].gainDb).toBe(0);
    });
  });

  it('holds every knob to the engine’s own range, and a missing range flat', () => {
    const read = clampKnobEqSettings({
      enabled: true,
      presetId: 'warmVinyl',
      bass: { gainDb: 40, frequencyHz: 5, focus: 3 },
      mid: { gainDb: -40, frequencyHz: 90000, focus: -1 },
      texture: 7,
      voice: 'plasma',
    });
    expect(read).toEqual({
      enabled: true,
      presetId: 'warmVinyl',
      bass: { gainDb: 12, frequencyHz: 30, focus: 1 },
      mid: { gainDb: -12, frequencyHz: 6000, focus: 0 },
      treble: KNOB_EQ_DEFAULTS.treble,
      texture: 1,
      voice: 'valve',
    });
    expect(
      clampKnobEqSettings({ texture: Number.NaN, treble: 'loud' }),
    ).toEqual(KNOB_EQ_DEFAULTS);
  });

  it('keeps a stored one as it was', () => {
    expect(clampKnobEqSettings(TUNED)).toEqual(TUNED);
    expect(rack({ knobEq: TUNED }).knobEq).toEqual(TUNED);
  });
});

describe('the knob EQ on the rack’s line', () => {
  it('leaves a rack without it the line it always was', () => {
    const plain = encodeChainSettings(rack());
    expect(plain).not.toContain(CHAIN_KNOB_EQ_TAG);
    expect(
      encodeChainSettings(rack({ knobEq: { ...TUNED, enabled: false } })),
    ).toEqual(plain);
  });

  it('stands after a game word written off, every knob where the engine reads it', () => {
    const line = encodeChainSettings(rack({ knobEq: TUNED }));
    const gameWord = chainWireLength(DSP_DEFAULTS.eq.bands.length);
    expect(line[gameWord]).toBe(0);
    expect(line.slice(gameWord + 1)).toEqual([
      CHAIN_KNOB_EQ_TAG,
      1,
      12,
      1,
      ...[4.5, 90, 0.3],
      ...[-2.5, 1800, 0.65],
      ...[3.5, 9500, 0.15],
      0.4,
      1,
    ]);
    expect(line.slice(gameWord + 1)).toHaveLength(CHAIN_KNOB_EQ_TRAILER);
    expect(isChainWirePayload(line)).toBe(true);
    expect(hasKnobEq(line)).toBe(true);
  });

  it('writes each voice as its place in the engine’s list', () => {
    KNOB_EQ_VOICES.forEach((voice, index) => {
      const line = encodeChainSettings(rack({ knobEq: { ...TUNED, voice } }));
      expect(line[line.length - 1]).toBe(index);
      expect(isChainWirePayload(line)).toBe(true);
    });
  });

  it('stands after Dynamics and before the preset’s curve', () => {
    const dynamics = { ...DYNAMICS_DEFAULTS, enabled: true };
    const line = appendPresetTone(
      encodeChainSettings(rack({ dynamics, knobEq: TUNED })),
      tone,
    );
    expect(isChainWirePayload(line)).toBe(true);
    expect(hasDynamics(line)).toBe(true);
    expect(hasKnobEq(line)).toBe(true);
    expect(hasPresetTone(line)).toBe(true);
    expect(line.indexOf(CHAIN_KNOB_EQ_TAG)).toBeGreaterThan(
      line.length - CHAIN_KNOB_EQ_TRAILER - 9,
    );
  });

  it('is refused at the boundary when it is not one the engine reads', () => {
    const line = encodeChainSettings(rack({ knobEq: TUNED }));
    const at = line.indexOf(CHAIN_KNOB_EQ_TAG);
    const broken = (index: number, value: number) => {
      const copy = [...line];
      copy[index] = value;
      return copy;
    };
    expect(isChainWirePayload(broken(at + 1, 2))).toBe(false);
    expect(isChainWirePayload(broken(at + 2, 13))).toBe(false);
    expect(isChainWirePayload(broken(at + 3, 0.5))).toBe(false);
    // The bass gain, each range's frequency outside its own sweep, the
    // last focus, the texture, and a voice the engine does not have.
    expect(isChainWirePayload(broken(at + 4, 12.5))).toBe(false);
    expect(isChainWirePayload(broken(at + 5, 301))).toBe(false);
    expect(isChainWirePayload(broken(at + 8, 199))).toBe(false);
    expect(isChainWirePayload(broken(at + 11, 1999))).toBe(false);
    expect(isChainWirePayload(broken(at + 12, 1.1))).toBe(false);
    expect(isChainWirePayload(broken(at + 13, -0.1))).toBe(false);
    expect(isChainWirePayload(broken(at + 14, KNOB_EQ_VOICES.length))).toBe(
      false,
    );
    expect(isChainWirePayload(broken(at + 14, 1.5))).toBe(false);
    expect(isChainWirePayload(line.slice(0, -1))).toBe(false);
  });

  it('is taken off for an engine before 1.34, the curve after it kept', () => {
    const before = encodeChainSettings(rack());
    const line = encodeChainSettings(rack({ knobEq: TUNED }));
    // The game word was written only for the trailer to stand after.
    expect(withoutKnobEq(line)).toEqual(before);
    const withCurve = appendPresetTone(line, tone);
    const older = lineForEngine(withCurve, engineReadsOf('1.33.0.0'));
    expect(hasKnobEq(older)).toBe(false);
    expect(hasPresetTone(older)).toBe(true);
    // Exactly the line that rack would be with the knob EQ switched off.
    expect(older).toEqual(appendPresetTone(before, tone));
    expect(lineForEngine(withCurve, engineReadsOf('1.34.0.0'))).toEqual(
      withCurve,
    );
    expect(hasKnobEq(legacyChainWithoutInactiveRoom(withCurve) ?? [])).toBe(
      false,
    );
  });

  it('keeps Dynamics for an engine that runs it and not the knob EQ', () => {
    const dynamics = { ...DYNAMICS_DEFAULTS, enabled: true };
    const withBoth = encodeChainSettings(rack({ dynamics, knobEq: TUNED }));
    const older = lineForEngine(withBoth, engineReadsOf('1.33.0.0'));
    expect(older).toEqual(encodeChainSettings(rack({ dynamics })));
  });

  it('is run by engine 1.34 and later', () => {
    expect(ENGINE_KNOB_EQ_SINCE).toEqual([1, 34]);
    expect(engineRunsKnobEq('1.33.9.0')).toBe(false);
    expect(engineRunsKnobEq('1.34.0.0')).toBe(true);
    expect(engineRunsKnobEq(undefined)).toBe(false);
  });

  it('is run by the engine this app is built with', () => {
    const resource = readFileSync(
      join(__dirname, '../../../../native/system-apo/src/engine.rc'),
      'utf8',
    );
    const version = /^FILEVERSION\s+(\d+),\s*(\d+),\s*(\d+),\s*(\d+)/m.exec(
      resource,
    );
    expect(version).not.toBeNull();
    expect(engineRunsKnobEq(version?.slice(1).join('.'))).toBe(true);
  });
});

/**
 * The engine's own test decodes lines frozen from this encoder
 * (`knob_eq_line_fixture.h`). Were the encoder to change and the header not,
 * the engine would go on passing against a line the app no longer writes:
 * so the header is read here and written again from the same settings.
 */
describe('the lines the engine is tested with', () => {
  const header = readFileSync(
    join(
      __dirname,
      '../../../../native/system-apo/tests/knob_eq_line_fixture.h',
    ),
    'utf8',
  );
  const fixture = (name: string): number[] => {
    const start = header.indexOf(`${name} =`);
    const end = header.indexOf(';', start);
    if (start < 0 || end < 0) {
      throw new Error(`${name} is not in the fixture`);
    }
    const text = [...header.slice(start, end).matchAll(/"([^"]*)"/g)]
      .map((match) => match[1])
      .join('');
    return text.trim().split(/\s+/).map(Number);
  };

  it('are what the encoder writes today', () => {
    const alone = encodeChainSettings(rack({ knobEq: TUNED }));
    expect(alone).toEqual(fixture('kKnobEqAloneLine'));
    expect(appendPresetTone(alone, tone)).toEqual(fixture('kKnobEqToneLine'));
    expect(
      appendPresetTone(
        encodeChainSettings(
          rack({
            gameMode: true,
            dynamics: { ...DYNAMICS_DEFAULTS, enabled: true, mix: 0.75 },
            knobEq: TUNED,
          }),
        ),
        tone,
      ),
    ).toEqual(fixture('kKnobEqAfterDynamicsLine'));
  });
});

describe('knob EQ profiles', () => {
  it('offers seven, each under a name of its own', () => {
    expect(KNOB_EQ_PRESETS.map((preset) => preset.id)).toEqual([
      'warmVinyl',
      'tapeDeck',
      'bigIron',
      'radioVoice',
      'openAir',
      'loudness',
      'punchyBass',
    ]);
    KNOB_EQ_PRESETS.forEach((preset) => {
      expect(preset.labelKey).toBe(`dsp.knobEqPreset.${preset.id}`);
    });
  });

  it('keeps every profile inside the knobs’ own ranges', () => {
    KNOB_EQ_PRESETS.forEach((preset) => {
      const set = knobEqSettingsOf(preset, true);
      expect(clampKnobEqSettings(set)).toEqual(set);
      expect(set.presetId).toBe(preset.id);
      KNOB_EQ_RANGES.forEach((range) => {
        expect(set[range].frequencyHz).toBeGreaterThanOrEqual(
          KNOB_EQ_SWEEPS[range].min,
        );
        expect(Math.abs(set[range].gainDb)).toBeLessThanOrEqual(
          KNOB_EQ_LIMITS.gainDb.max,
        );
      });
      expect(
        isChainWirePayload(encodeChainSettings(rack({ knobEq: set }))),
      ).toBe(true);
    });
  });

  it('hands out bands of its own, never the table’s', () => {
    const [first] = KNOB_EQ_PRESETS;
    const set = knobEqSettingsOf(first, true);
    set.bass.gainDb = 11;
    expect(knobEqSettingsOf(first, true).bass.gainDb).not.toBe(11);
  });
});
