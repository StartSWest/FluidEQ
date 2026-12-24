/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Which engine versions the app trusts to report what they are doing, and
 * the version the engine this tree builds actually carries — two files in
 * two languages that have to agree, or a working engine reads as "not
 * running" (the version too low) or a failing one reads as fine (the
 * minimum raised without the engine).
 */

import fs from 'fs';
import path from 'path';
import {
  ENGINE_CARRIED_SINCE,
  ENGINE_SPLIT_SINCE,
  ENGINE_CHANNELS_SINCE,
  engineKeepsEars,
  ENGINE_RACK_EARS_SINCE,
  engineRackKeepsEars,
  ENGINE_STATUS_SINCE,
  engineAtLeast,
  engineReportsCarried,
  engineReportsStatus,
  engineSupportsGameMode,
} from 'common/engineHealth';
import {
  supportsCurveComparison,
  supportsEqPhase,
} from 'common/curveComparison';
import {
  ENGINE_MATCHED_DESIGN_SINCE,
  ENGINE_TREBLE_CHOICE_SINCE,
  enginePlaysMatched,
  engineTakesTrebleChoice,
  groupPlaysMatched,
} from 'common/filterDesign';
import {
  ENGINE_GAME_RACK_EQ_SINCE,
  gameModePlaysRackMinimum,
} from 'common/dsp/rackPhase';
import {
  ENGINE_RACK_TREBLE_SINCE,
  engineTakesRackTreble,
} from 'common/dsp/rackTreble';
import {
  ENGINE_OUTPUT_CONFIG_SINCE,
  engineTakesOutputConfig,
} from 'common/outputConfigFiles';
import {
  ENGINE_RECORDED_ROOMS_SINCE,
  enginePlaysRecordedRooms,
} from '../../../common/dsp/engineLine';

const ENGINE_RC = path.join(
  __dirname,
  '../../../../native/system-apo/src/engine.rc',
);

const binaryVersion = (field: 'FILEVERSION' | 'PRODUCTVERSION'): string => {
  const text = fs.readFileSync(ENGINE_RC, 'utf8');
  const match = new RegExp(
    `^${field}\\s+(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)\\s*,\\s*(\\d+)`,
    'm',
  ).exec(text);
  if (!match) {
    throw new Error(`${field} not found in engine.rc`);
  }
  return match.slice(1, 5).join('.');
};

describe('engineReportsStatus', () => {
  it.each([
    ['1.1.0.0', true],
    ['1.1', true],
    ['1.2.0.0', true],
    ['1.10.0.0', true],
    ['2.0.0.0', true],
    // Every engine built before status files carried 1.0.0.0.
    ['1.0.0.0', false],
    ['0.9.0.0', false],
    ['', false],
    [undefined, false],
    ['1.1-beta', false],
    ['one.one', false],
  ])('%s → %s', (version, expected) => {
    expect(engineReportsStatus(version)).toBe(expected);
  });
});

describe('groupPlaysMatched', () => {
  it.each([
    ['1.14.0.0', 'precise', true],
    ['1.14.0.0', 'classic', false],
    // An engine that reads no choice plays what it always did: matched on
    // 1.13, the cookbook before it, whatever the file says.
    ['1.13.0.0', 'classic', true],
    ['1.13.0.0', 'precise', true],
    ['1.12.0.0', 'precise', false],
    [undefined, 'precise', false],
  ] as const)('%s, %s → %s', (version, choice, expected) => {
    expect(groupPlaysMatched(version, choice)).toBe(expected);
  });
});

describe('the engine this tree builds', () => {
  it('includes live Normalizer retargeting and measured output LUFS', () => {
    expect(engineAtLeast(binaryVersion('FILEVERSION'), [1, 24])).toBe(true);
    expect(engineAtLeast(binaryVersion('PRODUCTVERSION'), [1, 24])).toBe(true);
  });
  it('supports Game mode while older and unknown engines do not', () => {
    expect(engineSupportsGameMode(binaryVersion('FILEVERSION'))).toBe(true);
    expect(engineSupportsGameMode('1.9.0.0')).toBe(false);
    expect(engineSupportsGameMode(undefined)).toBe(false);
  });

  it('supports both official phase controls, unlike the experimental engine', () => {
    expect(supportsCurveComparison(binaryVersion('FILEVERSION'))).toBe(true);
    expect(supportsEqPhase(binaryVersion('FILEVERSION'))).toBe(true);
    expect(supportsCurveComparison('1.5.0.0')).toBe(false);
    expect(supportsEqPhase('1.5.0.0')).toBe(false);
  });
  it('carries a version the app trusts to report', () => {
    expect(engineReportsStatus(binaryVersion('FILEVERSION'))).toBe(true);
  });

  it('is not trusted a version early', () => {
    // Positive control for the one above: the version just below the
    // minimum is refused, so passing it means the minimum was checked.
    const [major, minor] = ENGINE_STATUS_SINCE;
    const below =
      minor > 0 ? `${major}.${minor - 1}.0.0` : `${major - 1}.99.0.0`;
    expect(engineReportsStatus(below)).toBe(false);
  });

  it('carries a version the app trusts to say when sound reaches it', () => {
    // The gate the bypassed-engine card stands on: without it a status with
    // no `carried` in it would be read as "no audio has come" on every
    // machine still running an older engine, and the card would accuse a
    // working one.
    expect(engineReportsCarried(binaryVersion('FILEVERSION'))).toBe(true);
    const [major, minor] = ENGINE_CARRIED_SINCE;
    const below =
      minor > 0 ? `${major}.${minor - 1}.0.0` : `${major - 1}.99.0.0`;
    expect(engineReportsCarried(below)).toBe(false);
  });

  it('builds the bands it is asked to build analog-matched', () => {
    // The graph draws a layer matched only from this version on
    // (`useMatchedDesign`); an engine.rc left behind the gate would have the
    // graph draw the cookbook over an engine playing the matched shape.
    expect(enginePlaysMatched(binaryVersion('FILEVERSION'))).toBe(true);
    const [major, minor] = ENGINE_MATCHED_DESIGN_SINCE;
    expect(enginePlaysMatched(`${major}.${minor - 1}.0.0`)).toBe(false);
  });

  it('reads the Treble choice, which an engine a version older ignores', () => {
    // The menu offers the choice and the graph draws Classic only from this
    // version on; an engine.rc left behind the gate would have the menu
    // offering a switch the engine never reads.
    expect(engineTakesTrebleChoice(binaryVersion('FILEVERSION'))).toBe(true);
    const [major, minor] = ENGINE_TREBLE_CHOICE_SINCE;
    expect(engineTakesTrebleChoice(`${major}.${minor - 1}.0.0`)).toBe(false);
  });

  it('plays the rack EQ’s Treble choice, which an engine a version older ignores', () => {
    // The DSP EQ page offers the choice, and its graph draws Precise, only
    // from this version on; an engine.rc left behind the gate would draw a
    // shape the rack in the engine does not play.
    expect(engineTakesRackTreble(binaryVersion('FILEVERSION'))).toBe(true);
    const [major, minor] = ENGINE_RACK_TREBLE_SINCE;
    expect(engineTakesRackTreble(`${major}.${minor - 1}.0.0`)).toBe(false);
  });

  it('plays the rack EQ in minimum phase in Game mode, which an engine a version older does not', () => {
    // The DSP EQ page says Linear costs nothing in Game mode only from this
    // version on; an engine.rc left behind the gate would hide 181 ms.
    const inEngine = { engine: 'fluid', libraryAudible: false } as const;
    expect(
      gameModePlaysRackMinimum({
        ...inEngine,
        dllVersion: binaryVersion('FILEVERSION'),
      }),
    ).toBe(true);
    const [major, minor] = ENGINE_GAME_RACK_EQ_SINCE;
    const dllVersion = `${major}.${minor - 1}.0.0`;
    expect(gameModePlaysRackMinimum({ ...inEngine, dllVersion })).toBe(false);
    // The Library player's host is built with the app.
    expect(
      gameModePlaysRackMinimum({
        ...inEngine,
        libraryAudible: true,
        dllVersion,
      }),
    ).toBe(true);
  });

  it('reads each output’s own files, which an engine a version older ignores', () => {
    // Every rack, room head, phase and treble file is written per output
    // from this version on, and an older engine is sent the one shared rack
    // instead; an engine.rc left behind the gate would be written files it
    // never reads, and every output would play no rack at all.
    expect(engineTakesOutputConfig(binaryVersion('FILEVERSION'))).toBe(true);
    const [major, minor] = ENGINE_OUTPUT_CONFIG_SINCE;
    expect(engineTakesOutputConfig(`${major}.${minor - 1}.0.0`)).toBe(false);
  });

  it('plays a second output from the main one’s sound, which an engine a version older cannot', () => {
    // A second output is named in the split file only from this version on;
    // an older engine gets the helper's copy of the sound instead.
    expect(
      engineAtLeast(binaryVersion('FILEVERSION'), ENGINE_SPLIT_SINCE),
    ).toBe(true);
    const [major, minor] = ENGINE_SPLIT_SINCE;
    expect(engineAtLeast(`${major}.${minor - 1}.0.0`, ENGINE_SPLIT_SINCE)).toBe(
      false,
    );
  });

  it('plays a band on the ear it is kept to, which an engine a version older cannot', () => {
    // Older engines read `Channel:` and ignored it: the window says so beside
    // the Channels row rather than leaving a one-eared band on both ears.
    expect(engineKeepsEars(binaryVersion('FILEVERSION'))).toBe(true);
    const [major, minor] = ENGINE_CHANNELS_SINCE;
    expect(engineKeepsEars(`${major}.${minor - 1}.0.0`)).toBe(false);
  });

  it('plays a rack band on the ear it is kept to, which an engine a version older cannot', () => {
    // Older engines read the band's switch word as on and played it on both
    // ears: the band menu says so rather than leaving it to be found by ear.
    expect(engineRackKeepsEars(binaryVersion('FILEVERSION'))).toBe(true);
    const [major, minor] = ENGINE_RACK_EARS_SINCE;
    expect(engineRackKeepsEars(`${major}.${minor - 1}.0.0`)).toBe(false);
  });

  it('plays a recorded room, which an engine a version older cannot', () => {
    // An older engine is sent the Room off: it would take the third renderer
    // for its first, and play another room under the chosen one's name.
    expect(enginePlaysRecordedRooms(binaryVersion('FILEVERSION'))).toBe(true);
    const [major, minor] = ENGINE_RECORDED_ROOMS_SINCE;
    expect(enginePlaysRecordedRooms(`${major}.${minor - 1}.0.0`)).toBe(false);
  });

  it('says the same version in both of its fields', () => {
    // The helper reads FILEVERSION; Explorer shows PRODUCTVERSION.
    expect(binaryVersion('PRODUCTVERSION')).toBe(binaryVersion('FILEVERSION'));
  });
});
