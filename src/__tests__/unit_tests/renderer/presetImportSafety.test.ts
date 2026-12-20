/*
Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later

@jest-environment node
*/

/**
 * Nothing that comes in as a preset is more than a preset (Ivan, 2026-11-29:
 * "make sure fluid cannot import malicious presets or code"). A preset file
 * dropped on Import, a pasted code and a short link all end as a name, numbers
 * and switches: a name cleaned of what could disguise it, stage profiles that
 * are factory names or nothing, unknown fields gone, every value clamped where
 * it plays, and a text too large to be a preset refused before it is read.
 *
 * The invisible characters are built from code points: written as escapes in
 * a source file, an editor once turned them into the characters themselves.
 */

import { deflateRawSync } from 'zlib';
import { MAXIMIZER_MAX_CEILING_DB } from '../../../common/dsp/chainStageSettings';
import {
  cleanUserPresetName,
  withoutInvisible,
} from '../../../common/userPresetsFile';
import {
  SHARED_TEXT_MAX,
  readSharedPreset,
} from '../../../renderer/eq/ownPresets/share/useSharedPreset';

const char = (code: number) => String.fromCharCode(code);
const RIGHT_TO_LEFT_OVERRIDE = char(0x202e);
const ZERO_WIDTH_SPACE = char(0x200b);
const BYTE_ORDER_MARK = char(0xfeff);
const ESCAPE = char(0x1b);
const ZERO_WIDTH_JOINER = char(0x200d);
const ZERO_WIDTH_NON_JOINER = char(0x200c);

/** A preset file as the DSP page writes one, with whatever `dsp` a test hands in. */
const presetFile = (name: string, dsp: string) =>
  `{"format":"fluideq-dsp-chain","version":1,"name":${JSON.stringify(name)},"dsp":${dsp}}`;

const packed = (json: string) =>
  `FQP1.${deflateRawSync(Buffer.from(json))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')}`;

beforeAll(() => {
  Object.assign(globalThis, { window: { electron: { ipcRenderer: {} } } });
});

describe('a preset name', () => {
  it('loses every character that could make it read as another', () => {
    const name = `Night${RIGHT_TO_LEFT_OVERRIDE}evird${ZERO_WIDTH_SPACE}${BYTE_ORDER_MARK}${ESCAPE}[31m`;
    expect(cleanUserPresetName(name)).toBe('Nightevird[31m');
  });

  it('keeps the joiners Hindi, Persian and emoji are spelled with', () => {
    const name = `क्${ZERO_WIDTH_JOINER}ष मی${ZERO_WIDTH_NON_JOINER}خواهم`;
    expect(cleanUserPresetName(name)).toBe(name);
  });

  it('stays on one line', () => {
    expect(cleanUserPresetName('Line one\nLine two\r\n\tthree')).toBe(
      'Line one Line two three',
    );
  });

  it('is cut at forty characters, never through the middle of one', () => {
    const cut = cleanUserPresetName('🎧'.repeat(50));
    expect(Array.from(cut)).toHaveLength(40);
    expect(cut).toBe('🎧'.repeat(40));
  });

  it('cleans who shared a preset the same way', () => {
    expect(withoutInvisible(`Mal${RIGHT_TO_LEFT_OVERRIDE}lory`)).toBe(
      'Mallory',
    );
  });
});

describe('a preset file brought in by Import', () => {
  it('comes in as a cleaned name and factory profiles only', async () => {
    const read = await readSharedPreset(
      presetFile(
        `${RIGHT_TO_LEFT_OVERRIDE}${'x'.repeat(100)}`,
        '{"maximizer":{"enabled":true,"presetId":"<img src=x onerror=alert(1)>"},"bassPunch":{"enabled":true,"presetId":"stage:mine"}}',
      ),
      false,
    );
    expect(read.ok).toBe(true);
    if (!read.ok) {
      return;
    }
    expect(read.preset.name).toBe('x'.repeat(40));
    expect(read.preset.settings.maximizer.presetId).toBe('');
    expect(read.preset.settings.bassPunch.presetId).toBe('');
  });

  it('keeps nothing the rack does not know, and plays every value inside its range', async () => {
    const read = await readSharedPreset(
      presetFile(
        'Bent',
        '{"evil":"rm -rf","maximizer":{"enabled":true,"driveDb":999,"ceilingDb":40,"script":"alert(1)"},"__proto__":{"polluted":true}}',
      ),
      false,
    );
    expect(read.ok).toBe(true);
    if (!read.ok) {
      return;
    }
    const settings = read.preset.settings as unknown as Record<string, unknown>;
    expect(settings.evil).toBeUndefined();
    expect(
      (settings.maximizer as Record<string, unknown>).script,
    ).toBeUndefined();
    expect(read.preset.settings.maximizer.driveDb).toBeLessThanOrEqual(12);
    expect(read.preset.settings.maximizer.ceilingDb).toBeLessThanOrEqual(
      MAXIMIZER_MAX_CEILING_DB,
    );
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('is refused when its name is nothing but invisible characters', async () => {
    await expect(
      readSharedPreset(
        presetFile(`${ZERO_WIDTH_SPACE}${RIGHT_TO_LEFT_OVERRIDE}`, '{}'),
        false,
      ),
    ).resolves.toEqual({ ok: false, problem: 'damaged' });
  });
});

describe('what Import will not read', () => {
  it('refuses a text too large to be a preset before reading it', async () => {
    const huge = `${presetFile('Huge', '{}')}${' '.repeat(SHARED_TEXT_MAX)}`;
    await expect(readSharedPreset(huge, false)).resolves.toEqual({
      ok: false,
      problem: 'tooLarge',
    });
  });

  it('reads a text just under the cap, as a control', async () => {
    const pad = ' '.repeat(SHARED_TEXT_MAX - 200);
    const read = await readSharedPreset(
      `${pad}${packed('{"n":"Under","d":{}}')}`,
      false,
    );
    expect(read.ok && read.preset.name).toBe('Under');
  });

  it('cleans a shared code’s name as a file’s', async () => {
    const read = await readSharedPreset(
      packed(JSON.stringify({ n: `Sly${RIGHT_TO_LEFT_OVERRIDE}name`, d: {} })),
      false,
    );
    expect(read.ok && read.preset.name).toBe('Slyname');
  });
});
