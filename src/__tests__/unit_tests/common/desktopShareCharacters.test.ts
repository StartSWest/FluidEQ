/** @jest-environment node */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// No invisible character in the shared desktop-sharing sources (Trojan
// Source): a bidi control can make code read differently from what runs, and
// an editor or copy step that drops a zero-width character changes a
// character class without a visible diff. FluidEQ copies these files byte for
// byte, so it copies this test too.
//
// The list is numbers on purpose: an escape typed into an editor or a tool
// can arrive as the very character it names.

const FORBIDDEN: readonly (readonly [number, number])[] = [
  [0x0000, 0x0008], // C0, before TAB
  [0x000b, 0x000c], // VT, FF (TAB, LF and CR are allowed)
  [0x000e, 0x001f], // C0, after CR
  [0x007f, 0x009f], // DEL, C1
  [0x061c, 0x061c], // Arabic letter mark
  [0x200b, 0x200f], // zero-width space, joiners; LRM, RLM
  [0x2028, 0x202e], // line and paragraph separators; bidi embeddings and overrides
  [0x2066, 0x2069], // bidi isolates
  [0xfeff, 0xfeff], // zero-width no-break space, byte-order mark
];

/** The checkout's root, from src/__tests__/unit_tests/common. */
const ROOT = join(__dirname, '..', '..', '..', '..');

// FluidEQ's layout: every file in the two folders — the copies and FluidEQ's
// own beside them — and the tests as ported to Jest (FluidWallpapers' tests/
// live under src/__tests__).
const FOLDERS = ['src/common/desktopShare', 'src/main/desktopShare'];
const SHARED_FILES = [
  ...FOLDERS.flatMap((folder) =>
    readdirSync(join(ROOT, folder)).map((name) => `${folder}/${name}`),
  ),
  'src/main/wallpaper/sharing.ts',
  'src/__tests__/unit_tests/common/desktopShareCharacters.test.ts',
  'src/__tests__/unit_tests/common/desktopShareProtocol.test.ts',
  'src/__tests__/unit_tests/common/desktopShareUpstream.test.ts',
  'src/__tests__/unit_tests/main/desktopShareAccount.test.ts',
  'src/__tests__/unit_tests/main/desktopShareKey.test.ts',
  'src/__tests__/unit_tests/main/desktopShareLink.test.ts',
  'src/__tests__/unit_tests/main/desktopShareNoClock.test.ts',
  'src/__tests__/unit_tests/main/desktopSharePipe.test.ts',
  'src/__tests__/unit_tests/main/desktopShareSession.test.ts',
  'src/__tests__/utils/desktopShareNet.ts',
  'src/__tests__/utils/desktopShareTemp.ts',
  'src/__tests__/utils/desktopShareFakes.ts',
  'src/__tests__/unit_tests/main/desktopShareInstalled.test.ts',
  'src/__tests__/unit_tests/main/desktopShareHelper.test.ts',
  'src/__tests__/unit_tests/main/desktopShareChannel.test.ts',
  'src/__tests__/unit_tests/main/desktopShareOurDesk.test.ts',
  'src/__tests__/unit_tests/main/desktopShareShow.test.ts',
  'src/__tests__/unit_tests/main/wallpaperSharing.test.ts',
  'src/__tests__/unit_tests/main/desktopShareRelease.test.ts',
  'src/__tests__/unit_tests/main/desktopShareShare.test.ts',
  'src/__tests__/unit_tests/main/desktopShareDeskPlan.test.ts',
  'src/__tests__/unit_tests/main/wallpaperDeskActions.test.ts',
];

const forbidden = (codePoint: number) =>
  FORBIDDEN.some(([low, high]) => codePoint >= low && codePoint <= high);

/** Each forbidden character as `line:column U+XXXX`. */
function findings(text: string): string[] {
  const found: string[] = [];
  let line = 1;
  let column = 0;
  // Array.from walks code points, as for...of on a string does.
  Array.from(text).forEach((character) => {
    const codePoint = character.codePointAt(0) as number;
    column += 1;
    if (forbidden(codePoint)) {
      found.push(
        `${line}:${column} U+${codePoint.toString(16).toUpperCase().padStart(4, '0')}`,
      );
    }
    if (codePoint === 0x0a) {
      line += 1;
      column = 0;
    }
  });
  return found;
}

describe('the shared desktop-sharing sources', () => {
  it('finds every forbidden character it is given', () => {
    const sample = ['a', 0x202e, 'b', 0x200b, 0x0007, '\n', 0xfeff]
      .map((each) =>
        typeof each === 'number' ? String.fromCodePoint(each) : each,
      )
      .join('');
    expect(findings(sample)).toEqual([
      '1:2 U+202E',
      '1:4 U+200B',
      '1:5 U+0007',
      '2:1 U+FEFF',
    ]);
    expect(findings('tab\tnewline\r\nend')).toEqual([]);
  });

  it.each(SHARED_FILES)('%s holds no invisible character', (path) => {
    const text = readFileSync(join(ROOT, path), 'utf8');
    expect(findings(text)).toEqual([]);
  });
});
