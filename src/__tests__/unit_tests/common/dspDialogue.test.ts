/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Dialogue (`dialogueStage.ts`): what is stored reads back in range, its
 * trailer stands on the line only while the stage is on and only for an
 * engine that reads it, the lines the engine is tested with are the lines
 * the encoder writes, and the film chains switch it on without the voice
 * model, which is the listener's alone.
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
  hasDialogue,
  hasKnobEq,
  hasPresetTone,
  isChainWirePayload,
  legacyChainWithoutInactiveRoom,
  withoutDialogue,
} from '../../../common/dsp/chainWire';
import {
  DIALOGUE_PRESETS,
  dialogueSettingsOf,
} from '../../../common/dsp/dialoguePresets';
import {
  clampDialogueSettings,
  DIALOGUE_DEFAULTS,
  dialogueHeadroomDb,
  dialogueRoomDb,
  IDialogueSettings,
} from '../../../common/dsp/dialogueStage';
import {
  CHAIN_DIALOGUE_TAG,
  CHAIN_DIALOGUE_TRAILER,
} from '../../../common/dsp/dialogueWire';
import { DYNAMICS_DEFAULTS } from '../../../common/dsp/dynamicsStage';
import { engineReadsOf, lineForEngine } from '../../../common/dsp/engineLine';
import type { IKnobEqSettings } from '../../../common/dsp/knobEqStage';
import { DSP_PRESETS } from '../../../common/dsp/presets';
import { applyStagePreset } from '../../../common/dsp/stagePresets';
import {
  ENGINE_DIALOGUE_SINCE,
  engineRunsDialogue,
} from '../../../common/engineHealth';

/** Values no other field on the line carries, so a misplaced one shows. */
const TUNED: IDialogueSettings = {
  enabled: true,
  presetId: '',
  isolate: true,
  clarity: 0.37,
  guard: 0.83,
  ai: true,
};

const KNOB: IKnobEqSettings = {
  enabled: true,
  presetId: '',
  isolate: false,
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

describe('a stored Dialogue read back', () => {
  it('reads a rack saved before the stage as one with it off', () => {
    expect(clampDialogueSettings(undefined)).toEqual(DIALOGUE_DEFAULTS);
    expect(clampDspSettings({ enabled: true }).dialogue).toEqual(
      DIALOGUE_DEFAULTS,
    );
    expect(DIALOGUE_DEFAULTS.enabled).toBe(false);
    expect(DIALOGUE_DEFAULTS.ai).toBe(false);
  });

  it('holds both dials to the engine’s range and keeps the rest', () => {
    expect(
      clampDialogueSettings({
        enabled: true,
        clarity: 4,
        guard: -1,
        ai: 'yes',
        isolate: 1,
      }),
    ).toEqual({
      ...DIALOGUE_DEFAULTS,
      enabled: true,
      clarity: 1,
      guard: 0,
      ai: false,
      isolate: false,
    });
    expect(clampDialogueSettings({ clarity: Number.NaN })).toEqual(
      DIALOGUE_DEFAULTS,
    );
    expect(clampDialogueSettings(TUNED)).toEqual(TUNED);
  });

  it('prints the dials as the engine plays them', () => {
    expect(dialogueRoomDb(1, false)).toBe(6);
    expect(dialogueRoomDb(1, true)).toBe(12);
    expect(dialogueHeadroomDb(0)).toBe(18);
    expect(dialogueHeadroomDb(1)).toBe(0);
  });
});

describe('Dialogue on the rack’s line', () => {
  it('is written only while the stage is on', () => {
    const plain = encodeChainSettings(rack());
    expect(hasDialogue(plain)).toBe(false);
    expect(
      encodeChainSettings(rack({ dialogue: { ...TUNED, enabled: false } })),
    ).toEqual(plain);
  });

  it('stands after the game word, written off, in the engine’s layout', () => {
    const line = encodeChainSettings(rack({ dialogue: TUNED }));
    const gameWord = chainWireLength(DSP_DEFAULTS.eq.bands.length);
    expect(isChainWirePayload(line)).toBe(true);
    expect(line[gameWord]).toBe(0);
    expect(line.slice(gameWord + 1)).toEqual([
      CHAIN_DIALOGUE_TAG,
      1,
      5,
      1,
      1,
      0.37,
      0.83,
      1,
    ]);
    expect(hasDialogue(line)).toBe(true);
  });

  it('stands after the knob EQ and before the curve, and every reader finds it', () => {
    const line = appendPresetTone(
      encodeChainSettings(rack({ knobEq: KNOB, dialogue: TUNED })),
      tone,
    );
    expect(isChainWirePayload(line)).toBe(true);
    expect(hasKnobEq(line)).toBe(true);
    expect(hasDialogue(line)).toBe(true);
    expect(hasPresetTone(line)).toBe(true);
    expect(line.indexOf(CHAIN_DIALOGUE_TAG)).toBeGreaterThan(
      line.indexOf(1263423298),
    );
  });

  it('refuses a trailer the engine would refuse', () => {
    const line = encodeChainSettings(rack({ dialogue: TUNED }));
    const at = line.indexOf(CHAIN_DIALOGUE_TAG);
    const broken = (index: number, value: number) => {
      const copy = [...line];
      copy[index] = value;
      return isChainWirePayload(copy);
    };
    expect(isChainWirePayload(line)).toBe(true); // control
    expect(broken(at + 1, 2)).toBe(false);
    expect(broken(at + 2, 4)).toBe(false);
    expect(broken(at + 3, 0.5)).toBe(false);
    expect(broken(at + 5, 1.5)).toBe(false);
    expect(broken(at + 6, -0.1)).toBe(false);
    expect(broken(at + 7, 2)).toBe(false);
    expect(isChainWirePayload(line.slice(0, -1))).toBe(false);
  });

  it('is taken off for an engine older than the stage, the curve kept', () => {
    const before = encodeChainSettings(rack());
    const line = encodeChainSettings(rack({ dialogue: TUNED }));
    expect(withoutDialogue(line)).toEqual(before);
    expect(withoutDialogue(appendPresetTone(line, tone))).toEqual(
      appendPresetTone(before, tone),
    );
    const older = lineForEngine(
      appendPresetTone(line, tone),
      engineReadsOf('1.37.0.0'),
    );
    expect(older).toEqual(appendPresetTone(before, tone));
    const newer = lineForEngine(
      appendPresetTone(line, tone),
      engineReadsOf('1.38.0.0'),
    );
    expect(newer).toEqual(appendPresetTone(line, tone)); // control
    expect(legacyChainWithoutInactiveRoom(line)).not.toContain(
      CHAIN_DIALOGUE_TAG,
    );
    expect(CHAIN_DIALOGUE_TRAILER).toBe(8);
  });

  it('is played from 1.38 on', () => {
    expect(ENGINE_DIALOGUE_SINCE).toEqual([1, 38]);
    expect(engineRunsDialogue('1.37.9.0')).toBe(false);
    expect(engineRunsDialogue('1.38.0.0')).toBe(true);
    expect(engineRunsDialogue(undefined)).toBe(false);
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
    expect(engineRunsDialogue(version?.slice(1).join('.'))).toBe(true);
  });
});

/**
 * The engine's own test decodes lines frozen from this encoder
 * (`dialogue_line_fixture.h`): the header is read here and written again from
 * the same settings, so the two cannot drift apart unnoticed.
 */
describe('the lines the engine is tested with', () => {
  const header = readFileSync(
    join(
      __dirname,
      '../../../../native/system-apo/tests/dialogue_line_fixture.h',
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
    const alone = encodeChainSettings(rack({ dialogue: TUNED }));
    expect(alone).toEqual(fixture('kDialogueAloneLine'));
    expect(appendPresetTone(alone, tone)).toEqual(fixture('kDialogueToneLine'));
    expect(
      appendPresetTone(
        encodeChainSettings(
          rack({
            gameMode: true,
            dynamics: { ...DYNAMICS_DEFAULTS, enabled: true, mix: 0.75 },
            knobEq: KNOB,
            dialogue: TUNED,
          }),
        ),
        tone,
      ),
    ).toEqual(fixture('kDialogueAfterKnobEqLine'));
  });
});

describe('the profiles and the film chains', () => {
  it('leave the voice model and Isolate off in every profile', () => {
    DIALOGUE_PRESETS.forEach((preset) => {
      const settings = dialogueSettingsOf(preset, true);
      expect(settings).toMatchObject({
        enabled: true,
        presetId: preset.id,
        ai: false,
        isolate: false,
      });
    });
  });

  it('switch Dialogue on in Movie and its Room copy, and nowhere else', () => {
    const on = DSP_PRESETS.filter((preset) => preset.settings.dialogue.enabled);
    expect(on.map((preset) => preset.id).sort()).toEqual([
      'movie',
      'movie-room',
    ]);
    on.forEach((preset) => {
      expect(preset.settings.dialogue).toMatchObject({
        presetId: 'movie',
        ai: false,
        isolate: false,
      });
    });
  });

  it('a saved profile keeps its sound but never its monitor', () => {
    const applied = applyStagePreset(
      'dialogue',
      { ...TUNED, isolate: true },
      DIALOGUE_DEFAULTS,
      'stage:dialogue:mine',
    );
    expect(applied).toMatchObject({
      enabled: true,
      presetId: 'stage:dialogue:mine',
      clarity: 0.37,
      guard: 0.83,
      isolate: false,
    });
  });
});
