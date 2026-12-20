/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Each band's own Saturation (engine 1.37): its stored amount, its DRIV
 * trailer on the rack's line, the line an older engine is given, and the
 * lines the engine's own test decodes.
 */
import { readFileSync } from 'fs';
import { join } from 'path';
import { FilterTypeEnum } from '../../../common/constants';
import {
  clampDspSettings,
  clampEqBand,
  DSP_DEFAULTS,
  IDspSettings,
  IEqBandSettings,
} from '../../../common/dsp/chain';
import {
  CHAIN_BAND_DRIVE_HEADER,
  CHAIN_BAND_DRIVE_TAG,
} from '../../../common/dsp/bandDriveWire';
import {
  appendPresetTone,
  encodeChainSettings,
  hasBandDrive,
  hasKnobEq,
  hasPresetTone,
  isChainWirePayload,
  legacyChainWithoutInactiveRoom,
  withoutBandDrive,
} from '../../../common/dsp/chainWire';
import { engineReadsOf, lineForEngine } from '../../../common/dsp/engineLine';
import { KNOB_EQ_DEFAULTS } from '../../../common/dsp/knobEqStage';
import { presetSupport } from '../../../common/dsp/presetCurve';
import { fromPresetFile, toPresetFile } from '../../../common/dsp/presetFile';
import {
  ENGINE_BAND_DRIVE_SINCE,
  engineRunsBandDrive,
} from '../../../common/engineHealth';

/** Bands 3, 7 and 14 at amounts no other band has (`band_drive_line_fixture.h`). */
const DRIVES: Record<number, number> = { 2: 0.35, 6: 0.6, 13: 1 };

const driven = (
  bands: readonly IEqBandSettings[] = DSP_DEFAULTS.eq.bands,
): IEqBandSettings[] =>
  bands.map((band, index) =>
    DRIVES[index] ? { ...band, drive: DRIVES[index] } : band,
  );

const rack = (
  more: Partial<IDspSettings> = {},
  bands: IEqBandSettings[] = driven(),
): IDspSettings =>
  clampDspSettings({
    ...DSP_DEFAULTS,
    enabled: true,
    eq: { ...DSP_DEFAULTS.eq, bands },
    ...more,
  });

const plain = (more: Partial<IDspSettings> = {}): IDspSettings =>
  rack(more, [...DSP_DEFAULTS.eq.bands]);

const tone = {
  matched: true,
  bands: [
    { type: FilterTypeEnum.PK, frequency: 3150, gain: 2.8, quality: 1.4 },
  ],
};

describe('a band’s stored Saturation', () => {
  const band = DSP_DEFAULTS.eq.bands[0];

  it('is kept from none to all, and absent where there is none', () => {
    expect(clampEqBand({ ...band, drive: 0.4 }, band).drive).toBe(0.4);
    expect(clampEqBand({ ...band, drive: 7 }, band).drive).toBe(1);
    expect(clampEqBand({ ...band, drive: 0 }, band)).not.toHaveProperty(
      'drive',
    );
    expect(clampEqBand({ ...band, drive: -1 }, band)).not.toHaveProperty(
      'drive',
    );
    expect(clampEqBand({ ...band, drive: 'hot' }, band)).not.toHaveProperty(
      'drive',
    );
    // A rack saved before it reads as one with no band driven.
    expect(
      clampDspSettings({ enabled: true }).eq.bands.some(
        (one) => one.drive !== undefined,
      ),
    ).toBe(false);
  });

  it('travels with a preset saved to a file and read back', () => {
    const read = fromPresetFile(toPresetFile('Warm', rack().eq));
    expect(read?.eq.bands.map((one) => one.drive ?? 0)).toEqual(
      rack().eq.bands.map((one) => one.drive ?? 0),
    );
  });

  it('keeps the rack’s EQ on under a preset whose band is driven', () => {
    const flat = { ...DSP_DEFAULTS.eq, enabled: true };
    expect(presetSupport(flat).enabled).toBe(false);
    expect(presetSupport({ ...flat, bands: driven(flat.bands) }).enabled).toBe(
      true,
    );
  });
});

describe('the bands’ Saturation on the rack’s line', () => {
  it('is left off a line where no band is driven, which stays as it was', () => {
    const line = encodeChainSettings(plain());
    expect(line).not.toContain(CHAIN_BAND_DRIVE_TAG);
    expect(hasBandDrive(line)).toBe(false);
    // A band driven but switched off drives nothing, and writes nothing.
    const off = driven().map((one) =>
      one.drive ? { ...one, enabled: false } : one,
    );
    expect(encodeChainSettings(rack({}, off))).not.toContain(
      CHAIN_BAND_DRIVE_TAG,
    );
  });

  it('carries one amount for each band, in their order, after a game word', () => {
    const line = encodeChainSettings(rack());
    expect(isChainWirePayload(line)).toBe(true);
    expect(hasBandDrive(line)).toBe(true);
    const at = line.indexOf(CHAIN_BAND_DRIVE_TAG);
    expect(line[at + 1]).toBe(1);
    expect(line[at + 2]).toBe(DSP_DEFAULTS.eq.bands.length);
    expect(line.slice(at + CHAIN_BAND_DRIVE_HEADER)).toEqual(
      DSP_DEFAULTS.eq.bands.map((_, index) => DRIVES[index] ?? 0),
    );
    // Written off where the line had no game word of its own.
    expect(line[at - 1]).toBe(0);
  });

  it('stands after the knob EQ and before the preset’s curve', () => {
    const line = appendPresetTone(
      encodeChainSettings(
        rack({ knobEq: { ...KNOB_EQ_DEFAULTS, enabled: true, texture: 0.4 } }),
      ),
      tone,
    );
    expect(isChainWirePayload(line)).toBe(true);
    expect(hasKnobEq(line)).toBe(true);
    expect(hasBandDrive(line)).toBe(true);
    expect(hasPresetTone(line)).toBe(true);
  });

  it('is refused at the boundary when it is not one the engine reads', () => {
    const line = encodeChainSettings(rack());
    const at = line.indexOf(CHAIN_BAND_DRIVE_TAG);
    const broken = (index: number, value: number) => {
      const copy = [...line];
      copy[index] = value;
      return copy;
    };
    expect(isChainWirePayload(line)).toBe(true); // control
    expect(isChainWirePayload(broken(at + 1, 2))).toBe(false);
    expect(isChainWirePayload(broken(at + 2, 14))).toBe(false);
    expect(isChainWirePayload(broken(at + 3 + 6, 1.01))).toBe(false);
    expect(isChainWirePayload(broken(at + 3 + 2, -0.01))).toBe(false);
    expect(isChainWirePayload(line.slice(0, -1))).toBe(false);
  });

  it('is taken off for an engine before 1.37, the curve after it kept', () => {
    const before = encodeChainSettings(plain());
    const line = encodeChainSettings(rack());
    expect(withoutBandDrive(line)).toEqual(before);
    const withCurve = appendPresetTone(line, tone);
    const older = lineForEngine(withCurve, engineReadsOf('1.36.0.0'));
    expect(hasBandDrive(older)).toBe(false);
    expect(hasPresetTone(older)).toBe(true);
    // Exactly the line that rack would be with no band driven.
    expect(older).toEqual(appendPresetTone(before, tone));
    expect(lineForEngine(withCurve, engineReadsOf('1.37.0.0'))).toEqual(
      withCurve,
    );
    expect(hasBandDrive(legacyChainWithoutInactiveRoom(withCurve) ?? [])).toBe(
      false,
    );
  });

  it('keeps the knob EQ for an engine that runs it and not the bands’ drive', () => {
    const knobEq = { ...KNOB_EQ_DEFAULTS, enabled: true, texture: 0.4 };
    const older = lineForEngine(
      encodeChainSettings(rack({ knobEq })),
      engineReadsOf('1.36.0.0'),
    );
    expect(older).toEqual(encodeChainSettings(plain({ knobEq })));
  });

  it('is run by engine 1.37 and later', () => {
    expect(ENGINE_BAND_DRIVE_SINCE).toEqual([1, 37]);
    expect(engineRunsBandDrive('1.36.9.0')).toBe(false);
    expect(engineRunsBandDrive('1.37.0.0')).toBe(true);
    expect(engineRunsBandDrive(undefined)).toBe(false);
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
    expect(engineRunsBandDrive(version?.slice(1).join('.'))).toBe(true);
  });
});

/**
 * The engine's own test decodes lines frozen from this encoder
 * (`band_drive_line_fixture.h`). Were the encoder to change and the header
 * not, the engine would go on passing against a line the app no longer
 * writes: so the header is read here and written again from the same
 * settings.
 */
describe('the lines the engine is tested with', () => {
  const header = readFileSync(
    join(
      __dirname,
      '../../../../native/system-apo/tests/band_drive_line_fixture.h',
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
    const alone = encodeChainSettings(rack());
    expect(alone).toEqual(fixture('kBandDriveAloneLine'));
    expect(appendPresetTone(alone, tone)).toEqual(
      fixture('kBandDriveToneLine'),
    );
    expect(
      appendPresetTone(
        encodeChainSettings(
          rack({
            gameMode: true,
            knobEq: { ...KNOB_EQ_DEFAULTS, enabled: true, texture: 0.4 },
          }),
        ),
        tone,
      ),
    ).toEqual(fixture('kBandDriveAfterKnobEqLine'));
  });
});
