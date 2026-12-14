/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Punch between the app and the engine: what a profile may hold, the line
 * the config carries for it (`punch_test.cpp` reads the same line on the
 * engine's side), and which engine the dial waits for.
 */

import fs from 'fs';
import path from 'path';
import { getDefaultState } from 'common/constants';
import {
  DEFAULT_PUNCH,
  ENGINE_PUNCH_SINCE,
  PUNCH_MAX_DB,
  engineRunsPunch,
  punchDirective,
  toPunch,
} from 'common/punch';
import { stateToApoFiles } from '../../../main/apoRender';
import {
  defaultOutputSound,
  sanitizeOutputSound,
} from '../../../main/outputSoundPersistence';

describe('toPunch', () => {
  it('keeps a Punch as it was saved', () => {
    expect(toPunch({ db: 4.5, character: 'breathe' })).toEqual({
      db: 4.5,
      character: 'breathe',
    });
  });

  it('holds the amount to the dial and a return it does not know to Tight', () => {
    expect(toPunch({ db: 40, character: 'tight' })?.db).toBe(PUNCH_MAX_DB);
    expect(toPunch({ db: -3, character: 'tight' })?.db).toBe(0);
    expect(toPunch({ db: 3, character: 'loud' })).toEqual({
      db: 3,
      character: 'tight',
    });
  });

  it.each([undefined, null, 6, 'six', {}, { db: '6' }, { db: Number.NaN }])(
    'is none for %p',
    (value) => {
      expect(toPunch(value)).toBeUndefined();
    },
  );
});

describe('the engine’s line', () => {
  it('says the amount and the return', () => {
    expect(punchDirective({ db: 6, character: 'tight' })).toEqual([
      '# FluidEQPunch: 6 TIGHT',
    ]);
    expect(punchDirective({ db: 4.5, character: 'breathe' })).toEqual([
      '# FluidEQPunch: 4.5 BREATHE',
    ]);
  });

  it('is not written while there is no Punch', () => {
    // A config that never used it is byte for byte what it was.
    expect(punchDirective(undefined)).toEqual([]);
    expect(punchDirective(DEFAULT_PUNCH)).toEqual([]);
    expect(punchDirective({ db: 0, character: 'breathe' })).toEqual([]);
  });

  it('follows the Auto normalize line in an output’s config', () => {
    const state = { ...getDefaultState(), isEnabled: true };
    const plain = stateToApoFiles(state)?.engineDirectives ?? [];
    const punched =
      stateToApoFiles({ ...state, punch: { db: 6, character: 'breathe' } })
        ?.engineDirectives ?? [];
    expect(plain.some((line) => line.includes('FluidEQPunch'))).toBe(false);
    expect(punched.indexOf('# FluidEQPunch: 6 BREATHE')).toBe(
      punched.indexOf('# FluidEQAutoPreamp: ON') + 1,
    );
    // Everything else the output asks of the engine is untouched by it.
    expect(punched.filter((line) => !line.includes('FluidEQPunch'))).toEqual(
      plain,
    );
  });
});

describe('a profile’s Punch', () => {
  it('is kept through a save, made safe', () => {
    expect(
      sanitizeOutputSound({ punch: { db: 40, character: 'x' } }).punch,
    ).toEqual({ db: PUNCH_MAX_DB, character: 'tight' });
  });

  it('stays absent in a profile that never had one', () => {
    expect(sanitizeOutputSound({}).punch).toBeUndefined();
  });

  it('is none in a neutral profile', () => {
    expect(defaultOutputSound().punch).toEqual(DEFAULT_PUNCH);
  });
});

describe('the engine that plays it', () => {
  const builtVersion = (): string => {
    const text = fs.readFileSync(
      path.join(__dirname, '../../../../native/system-apo/src/engine.rc'),
      'utf8',
    );
    const match = /^FILEVERSION\s+(\d+)\s*,\s*(\d+)/m.exec(text);
    if (!match) {
      throw new Error('FILEVERSION not found in engine.rc');
    }
    return `${match[1]}.${match[2]}.0.0`;
  };

  it('is the one this tree builds, and not the one before it', () => {
    expect(engineRunsPunch(builtVersion())).toBe(true);
    const [major, minor] = ENGINE_PUNCH_SINCE;
    expect(engineRunsPunch(`${major}.${minor - 1}.0.0`)).toBe(false);
    expect(engineRunsPunch(undefined)).toBe(false);
  });
});
