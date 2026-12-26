/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A worn theme's own numbers, titles and icons. What this holds is what kept
 * the window from moving when a theme brought a face: the face never has the
 * space, so the window's font still lays every line out; its digits are all as
 * wide as each other; and off is off, sheet and all.
 */

import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import { render } from '@testing-library/react';
import { HAND_FACES, HAND_ICON_PLACES } from 'common/lookPackHand';
import PlaceIcon from 'renderer/shell/PlaceIcon';
import { WORKSPACE_PLACES } from 'renderer/shell/workspacePlaces';
import themeHandCss from 'renderer/themeHand/themeHandCss';
import drawThemeHand, { setThemeHandWorn } from 'renderer/themeHand/wornHand';
import { packOf, themeFile } from '../../utils/lookPackKit';

const ROOT = path.join(__dirname, '../../../..');
const FACES = path.join(ROOT, 'src/renderer/themeHand/faces');
// The draughtsman's letter is Windows' own Bahnschrift, and Jost, which is
// shipped as itself, where there is none: it has no file here.
const SHIPPED_FACES = HAND_FACES.filter((face) => face !== 'draughtsman');

const root = () => document.documentElement;
const sheet = () => document.getElementById('look-pack-theme-hand');

afterEach(() => {
  setThemeHandWorn(true);
  drawThemeHand(undefined);
});

/** The characters of each `@font-face` in a sheet, as pairs of code points. */
const rangesIn = (css: string): [number, number][][] =>
  [...css.matchAll(/unicode-range: ([^;]+);/g)].map(([, list]) =>
    list.split(', ').map((range) => {
      const [from, to] = range
        .slice(2)
        .split('-')
        .map((code) => parseInt(code, 16));
      return [from, to ?? from];
    }),
  );
const holds = (ranges: [number, number][], character: string) =>
  ranges.some(
    ([from, to]) =>
      character.charCodeAt(0) >= from && character.charCodeAt(0) <= to,
  );

describe('the faces a theme writes with', () => {
  it.each(HAND_FACES)(
    '%s never has the space, so the window’s font lays the line out',
    (face) => {
      const faces = rangesIn(themeHandCss({ numbers: face, titles: face }, {}));
      expect(faces.length).toBeGreaterThanOrEqual(5);
      faces.forEach((ranges) => {
        expect(holds(ranges, ' ')).toBe(false);
        expect(holds(ranges, '\u00a0')).toBe(false);
      });
    },
  );

  it('writes a number’s digits, signs and k, and leaves its unit', () => {
    const [figures] = rangesIn(themeHandCss({ numbers: 'jost' }, {}));
    [...'0123456789+-\u2212.,kK'].forEach((character) =>
      expect(holds(figures, character)).toBe(true),
    );
    [...'dBHz%'].forEach((character) =>
      expect(holds(figures, character)).toBe(false),
    );
  });

  it('titles only the languages it can write whole', () => {
    const latin = themeHandCss({ titles: 'vt323' }, {});
    expect(latin).toContain(':lang(de)');
    expect(latin).not.toContain(':lang(ru)');
    expect(latin).not.toContain(':lang(ja)');
    expect(themeHandCss({ titles: 'jost' }, {})).toContain(':lang(ru)');
  });

  /** How wide each digit is in a TrueType file, by its own tables. */
  const digitWidths = (file: string): number[] => {
    const font = readFileSync(file);
    const tables = new Map(
      Array.from({ length: font.readUInt16BE(4) }, (_, index) => {
        const at = 12 + index * 16;
        return [
          font.toString('latin1', at, at + 4),
          font.readUInt32BE(at + 8),
        ] as const;
      }),
    );
    const table = (tag: string) => tables.get(tag) ?? 0;
    // Format 4, as `cut-face.mjs` writes it: runs of characters and a step.
    const map = table('cmap') + 12;
    const runs = font.readUInt16BE(map + 6) / 2;
    const glyphOf = (code: number) => {
      const run = Array.from({ length: runs }, (_, index) => index).find(
        (index) => code <= font.readUInt16BE(map + 14 + index * 2),
      );
      const step = map + 16 + runs * 4 + (run ?? 0) * 2;
      return (code + font.readUInt16BE(step)) % 65536;
    };
    return [...'0123456789'].map((digit) =>
      font.readUInt16BE(table('hmtx') + glyphOf(digit.charCodeAt(0)) * 4),
    );
  };

  it.each(
    readdirSync(FACES).flatMap((face) =>
      readdirSync(path.join(FACES, face))
        .filter((file) => file.endsWith('.ttf'))
        .map((file) => `${face}/${file}`),
    ),
  )('%s gives every digit one width', (file) => {
    const widths = digitWidths(path.join(FACES, file));
    expect(widths[0]).toBeGreaterThan(400);
    expect(new Set(widths).size).toBe(1);
  });

  it('ships each with its licence, and names them where the licences are', () => {
    const notices = readFileSync(
      path.join(ROOT, 'assets/licenses/THIRD-PARTY-NOTICES.txt'),
      'utf8',
    );
    expect(readdirSync(FACES).sort()).toEqual([...SHIPPED_FACES].sort());
    SHIPPED_FACES.forEach((face) => {
      const licence = readFileSync(path.join(FACES, face, 'OFL.txt'), 'utf8');
      expect(licence).toContain('SIL Open Font License, Version 1.1');
    });
    [
      'VT323',
      'Zen Antique',
      'Jost',
      'FluidEQ Manuscript',
      'FluidEQ Wireless',
      'FluidEQ Marquee',
      'FluidEQ Varsity',
      'FluidEQ Bubble',
      'FluidEQ Jukebox',
      'Oswald',
      'Oxanium',
      'Chakra Petch',
      'Philosopher',
      'Libre Caslon Text',
      'DM Serif Display',
      'Patrick Hand',
    ].forEach((name) => expect(notices).toContain(name));
  });
});

describe('the places’ icons', () => {
  it('draws every place of the bar and the EQ, one cell each', () => {
    const places = [...Object.keys(WORKSPACE_PLACES), 'eq'].sort();
    expect([...HAND_ICON_PLACES].sort()).toEqual(places);
    const css = themeHandCss(
      { icons: { strip: 'grain' } },
      { grain: 'blob:grain' },
    );
    const cells = [...css.matchAll(/--hand-cell: ([\d.]+)%/g)].map(([, at]) =>
      Number(at),
    );
    expect(new Set(cells).size).toBe(HAND_ICON_PLACES.length);
    expect(css).toContain('blob:grain');
  });

  it('says which place it is wherever it stands', () => {
    const { container } = render(<PlaceIcon place="eq" className="glyph" />);
    expect(container.firstElementChild?.getAttribute('class')).toBe(
      'glyph place-icon place-icon--eq',
    );
  });
});

describe('on the window', () => {
  const PACK = packOf(
    themeFile({
      hand: { numbers: 'jost', icons: { pen: { nib: 'cut' } } },
    }),
  );

  it('names the parts the theme brings, and goes with it', () => {
    drawThemeHand(PACK);
    expect(root().dataset.themeHand).toBe('numbers pen');
    expect(sheet()?.textContent).toContain('--hand-pen-end: butt');
    drawThemeHand(packOf(themeFile({})));
    expect(root().dataset.themeHand).toBeUndefined();
    expect(sheet()).toBeNull();
  });

  it('gives way to FluidEQ’s own letter with the theme still on', () => {
    drawThemeHand(PACK);
    setThemeHandWorn(false);
    drawThemeHand(PACK);
    expect(root().dataset.themeHand).toBeUndefined();
    setThemeHandWorn(true);
    drawThemeHand(PACK);
    expect(root().dataset.themeHand).toBe('numbers pen');
  });
});
