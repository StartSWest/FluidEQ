/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A whole Gaming profile as one line (`FQG1.`): it comes back sounding the
 * same, leaves the poster's headphone correction home unless asked, and is
 * read as strictly as a pasted preset — a bomb, a `__proto__`, a hidden
 * character or a filter the EQ does not know gets nowhere.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { deflateRawSync } from 'node:zlib';
import {
  CompressionStream as NodeCompressionStream,
  DecompressionStream as NodeDecompressionStream,
} from 'node:stream/web';
import {
  TextDecoder as NodeTextDecoder,
  TextEncoder as NodeTextEncoder,
} from 'node:util';
import { FilterTypeEnum } from 'common/constants';
import { clampDspSettings, DSP_DEFAULTS } from 'common/dsp/chain';
import { portableDspChainSettings } from 'common/dsp/dspChainPresetFile';
import {
  GAME_OWN_CURVE_ID,
  gameCurveVoicing,
  gameCurveVoicingId,
} from 'common/dsp/gameCurves';
import { dspVoicingPresetId } from 'common/dsp/presetVoicing';
import type { IPresetV2 } from 'common/profileTypes';
import {
  shareInputOfSound,
  soundOfSharedProfile,
} from 'common/gamingShare/gamingShareSound';
import {
  encodeGamingShareCode,
  GAMING_CODE_MAX,
  type IGamingShareInput,
  readGamingShareCode,
} from 'common/gamingShare/gamingShareCode';
import { toBase64Url } from 'common/presetShare/presetShareCode';
import neutralProfileSound from '../../../main/neutralProfileSound';

Object.assign(globalThis, {
  CompressionStream: NodeCompressionStream,
  DecompressionStream: NodeDecompressionStream,
  TextEncoder: NodeTextEncoder,
  TextDecoder: NodeTextDecoder,
});

const competitive = gameCurveVoicingId('competitive');

const rack = clampDspSettings({
  ...DSP_DEFAULTS,
  presetId: 'gaming',
  gameMode: true,
  footsteps: {
    ...DSP_DEFAULTS.footsteps,
    enabled: true,
    lift: 0.6,
    environment: -0.4,
    voices: 0.5,
  },
  room: {
    ...DSP_DEFAULTS.room,
    enabled: true,
    presetId: 'concertHall',
    walls: 0.3,
    head: 'large',
    bassManagement: false,
    crossoverHz: 120,
  },
});

const input = (over: Partial<IGamingShareInput> = {}): IGamingShareInput => ({
  name: 'Night Raid',
  dsp: rack,
  curve: {
    voicingId: competitive,
    bands: [
      { type: FilterTypeEnum.LSC, frequency: 90, gain: -3, quality: 0.7 },
      { type: FilterTypeEnum.PK, frequency: 2400, gain: 4.5, quality: 1.2 },
    ],
  },
  headphone: {
    bands: [
      { type: FilterTypeEnum.PK, frequency: 6000, gain: -32, quality: 4 },
    ],
  },
  madeFor: ['Counter-Strike 2', 'Valorant'],
  includeRoom: true,
  includeHeadphone: false,
  ...over,
});

/** A payload of our own making, packed the way the encoder packs one. */
const pack = async (payload: string): Promise<string> =>
  `FQG1.${toBase64Url(new Uint8Array(deflateRawSync(Buffer.from(payload, 'utf8'))))}`;

const readOk = async (code: string) => {
  const read = await readGamingShareCode(code);
  if (!read.ok) {
    throw new Error(`expected a profile, got ${read.problem}`);
  }
  return read.profile;
};

describe('a Gaming profile share code', () => {
  it('comes back with the rack, the curve and the games it was made for', async () => {
    const code = await encodeGamingShareCode(input());
    expect(code.startsWith('FQG1.')).toBe(true);
    const profile = await readOk(`Try this: ${code} — gg`);
    expect(profile.name).toBe('Night Raid');
    expect(profile.madeFor).toEqual(['Counter-Strike 2', 'Valorant']);
    expect(profile.dsp.gameMode).toBe(true);
    expect(profile.dsp.footsteps).toMatchObject({
      enabled: true,
      lift: 0.6,
      environment: -0.4,
      voices: 0.5,
    });
    expect(profile.dsp.room).toMatchObject({
      enabled: true,
      presetId: 'concertHall',
      walls: 0.3,
    });
    expect(profile.curve?.voicingId).toBe(competitive);
    expect(Object.values(profile.curve?.filters ?? {})).toEqual([
      { id: '0', type: 'LSC', frequency: 90, gain: -3, quality: 0.7 },
      { id: '1', type: 'PK', frequency: 2400, gain: 4.5, quality: 1.2 },
    ]);
  });

  it('plays what the listener owns as the listener left it', async () => {
    const profile = await readOk(await encodeGamingShareCode(input()));
    // The head and bass management fit somebody's ears and speakers.
    expect(profile.dsp.room.head).toBe(DSP_DEFAULTS.room.head);
    expect(profile.dsp.room.bassManagement).toBe(
      DSP_DEFAULTS.room.bassManagement,
    );
    expect(profile.dsp.room.crossoverHz).toBe(DSP_DEFAULTS.room.crossoverHz);
    // The Normalizer and the Master, as a shared preset leaves them.
    const portable = portableDspChainSettings(rack);
    expect(profile.dsp.normalizer).toEqual(portable.normalizer);
    expect(profile.dsp.master).toEqual(portable.master);
  });

  it('leaves the headphone correction out unless the poster asks', async () => {
    const left = await readOk(await encodeGamingShareCode(input()));
    expect(left.headphone).toBeUndefined();

    const kept = await readOk(
      await encodeGamingShareCode(input({ includeHeadphone: true })),
    );
    // At a correction's reach, past a slider's ±20 dB.
    expect(Object.values(kept.headphone?.filters ?? {})).toEqual([
      { id: '0', type: 'PK', frequency: 6000, gain: -32, quality: 4 },
    ]);
  });

  it('arrives with the Room off when the poster keeps it', async () => {
    const profile = await readOk(
      await encodeGamingShareCode(input({ includeRoom: false })),
    );
    expect(profile.dsp.room).toEqual(DSP_DEFAULTS.room);
    // The rest of the rack still travels.
    expect(profile.dsp.footsteps.enabled).toBe(true);
  });

  it('refuses a code too long to be one before unpacking it', async () => {
    const read = await readGamingShareCode(
      `FQG1.${'A'.repeat(GAMING_CODE_MAX + 1)}`,
    );
    expect(read).toEqual({ ok: false, problem: 'damaged' });
  });

  it('stops unpacking a bomb at its limit', async () => {
    // A few kilobytes that would inflate to megabytes of JSON.
    const bomb = await pack(
      JSON.stringify({ n: 'Bomb', d: {}, pad: 'x'.repeat(4 * 1024 * 1024) }),
    );
    expect(bomb.length).toBeLessThan(GAMING_CODE_MAX);
    expect(await readGamingShareCode(bomb)).toEqual({
      ok: false,
      problem: 'damaged',
    });
  });

  it('assigns nothing through __proto__ and keeps no hidden character', async () => {
    const code = await pack(
      `{"n":"Sni\u200bper\u202e Nest","d":{"__proto__":{"polluted":true},` +
        `"footsteps":{"__proto__":{"polluted":true},"lift":0.4}},` +
        `"g":["Hal\u200blo","hallo",7,"${'y'.repeat(200)}"]}`,
    );
    const profile = await readOk(code);
    expect(profile.name).toBe('Sniper Nest');
    expect(profile.dsp.footsteps.lift).toBe(0.4);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(
      (profile.dsp as unknown as Record<string, unknown>).polluted,
    ).toBeUndefined();
    // Cleaned, once per name, cut to a list's length; a number is no name.
    expect(profile.madeFor).toEqual(['Hallo', 'y'.repeat(80)]);
  });

  it('refuses stages, filter types and curve names it does not know', async () => {
    const code = await pack(
      JSON.stringify({
        n: 'Odd',
        d: {
          mystery: { enabled: true },
          footsteps: { presetId: 'user:my-own' },
        },
        c: {
          v: 'C:\\Windows\\curve',
          b: [
            ['XX', 1000, 6, 1],
            ['PK', 1000, 99, 1],
            ['PK', 'loud', 3, 1],
          ],
        },
        h: { b: [['ZZ', 100, 3, 1]] },
      }),
    );
    const profile = await readOk(code);
    expect(
      (profile.dsp as unknown as Record<string, unknown>).mystery,
    ).toBeUndefined();
    expect(profile.dsp.footsteps.presetId).toBe('');
    // A name nobody here knows plays as the game's own curve.
    expect(profile.curve?.voicingId).toBe(GAME_OWN_CURVE_ID);
    // Only the band that is a band survives, clamped where it plays.
    expect(Object.values(profile.curve?.filters ?? {})).toEqual([
      { id: '0', type: 'PK', frequency: 1000, gain: 20, quality: 1 },
    ]);
    expect(profile.headphone).toBeUndefined();
  });

  it('tells a newer code from a damaged one', async () => {
    expect(await readGamingShareCode('FQG2.abc')).toEqual({
      ok: false,
      problem: 'newer',
    });
    expect(await readGamingShareCode('no code here')).toEqual({
      ok: false,
      problem: 'missing',
    });
    expect(await readGamingShareCode('FQG1.!!!')).toEqual({
      ok: false,
      problem: 'missing',
    });
    expect(await readGamingShareCode('FQG1.AAAA')).toEqual({
      ok: false,
      problem: 'damaged',
    });
  });

  it('fits a whole profile with a sampled curve and correction', async () => {
    const points = Array.from({ length: 127 }, (_, i) => ({
      frequency: Math.round(20 * 1000 ** (i / 126) * 10) / 10,
      gain: Math.round(Math.sin(i / 7) * 600) / 100,
    }));
    const code = await encodeGamingShareCode(
      input({
        includeHeadphone: true,
        curve: { voicingId: competitive, points },
        headphone: { bands: [], points },
      }),
    );
    expect(code.length).toBeLessThan(GAMING_CODE_MAX / 2);
    const profile = await readOk(code);
    expect(profile.curve?.graphicEq).toHaveLength(127);
    expect(profile.headphone?.graphicEq).toHaveLength(127);
  });
});

describe('the frozen base', () => {
  it('never changes, or every code made before reads differently', () => {
    const text = readFileSync(
      path.join(__dirname, '../../../common/gamingShare/gamingShareBase1.json'),
      'utf8',
    );
    // Its content, not its text: the commit hook's formatter rewrites the
    // file's layout, and a code is read against the parsed values alone. The
    // first pin was of the text before the formatter had run, and failed on
    // the very commit that landed it.
    const digest = createHash('sha256')
      .update(JSON.stringify(JSON.parse(text)))
      .digest('hex');
    expect(digest).toBe(
      '251429d6b6a095500e0f156cdc63b617d2bc044d0067d0445aa3a57d5e2c6e02',
    );
  });
});

describe('a saved sound through a code and back', () => {
  it('keeps its game curve by name and plays it on the Preset layer', async () => {
    const voicing = gameCurveVoicing(competitive);
    if (!voicing) {
      throw new Error('the Competitive curve is gone');
    }
    // A game copy's Preset layer names its curve with the layer's prefix.
    expect(voicing.profileId).toBe(`dsp:${competitive}`);
    const sound: IPresetV2 = { ...neutralProfileSound(), dsp: rack, voicing };
    const code = await encodeGamingShareCode({
      name: 'Night Raid',
      ...shareInputOfSound(sound),
      madeFor: [],
      includeRoom: true,
      includeHeadphone: false,
    });
    const profile = await readOk(code);
    expect(profile.curve?.voicingId).toBe(competitive);
    const back = soundOfSharedProfile(profile, neutralProfileSound());
    expect(back.voicing?.profileId).toBe(voicing.profileId);
    expect(dspVoicingPresetId(back.voicing)).toBe(competitive);
    // The control: a curve no game curve names comes back as the game's own.
    const other = await readOk(
      await encodeGamingShareCode({
        ...input(),
        curve: { voicingId: 'pop', bands: input().curve?.bands },
      }),
    );
    expect(other.curve?.voicingId).toBe(GAME_OWN_CURVE_ID);
  });
});
