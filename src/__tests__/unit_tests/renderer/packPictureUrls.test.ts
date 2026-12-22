/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A worn theme's sheets point at its pictures by short addresses, never by
 * the pictures' data (Ivan, 2026-12-15: "review that themes and app css is
 * performant"). Saddle leather's sheets carried its 250 KB leather six
 * times, 1.7 MB of style text, and a class change on the title bar or the
 * transport bar, whose backgrounds draw that leather through the plate's
 * variables, took 2.5 ms against 0.08 ms with the window's own look. Held
 * here: every sheet of the pack, the theme's name in the title bar and a
 * knobs pack's sheet point at one address per picture, made from the
 * picture's own bytes, and the addresses go when nothing draws the pack.
 */

import { readLookPack, type ILookPack } from 'common/lookPack';
import { ownedLookPack, watchLookStore } from 'renderer/store/lookStoreState';
import { takeOffWindowTheme, wearWindowTheme } from 'renderer/store/wornLooks';
import { useWornThemeName } from 'renderer/store/wornThemeName';
import useControlsPackSheet from 'renderer/store/controlsPackSheets';
import { renderHook } from '@testing-library/react';
import { plate, TILE } from '../../utils/lookPackKit';
import { controlsPack } from '../../utils/controlsPackKit';

jest.mock('renderer/utils/graphStyle', () => ({
  getGraphLookId: jest.fn(),
  setGraphLook: jest.fn(),
  takeOffStoreGraphLook: jest.fn(),
}));
jest.mock('renderer/store/lookStoreState', () => ({
  defaultThemeId: () => 'blued-steel',
  ownedLookPack: jest.fn(),
  ownedLookPacks: jest.fn(() => []),
  useLookStore: jest.fn(() => ({ packs: [] })),
  watchLookStore: jest.fn(() => () => {}),
  isLookStoreSettled: jest.fn(() => false),
  isBundledLook: jest.fn(() => false),
  isLookStorePlusMember: jest.fn(() => false),
  listedLook: jest.fn(),
}));
// The inks of a DSP skin's plate and glass read the whole theme; not asked
// about here.
jest.mock('renderer/store/stageSides', () => ({ setStageSides: jest.fn() }));
jest.mock('renderer/utils/theme', () => ({
  DEFAULT_SHADE: 40,
  setThemeShadeInBothWindows: jest.fn(),
  // A window that never moves: what goes with the side goes on at once.
  setThemeShadeSide: jest.fn(
    (_side: unknown, step?: { alongside?: () => void }) => step?.alongside?.(),
  ),
}));
jest.mock('renderer/utils/windowTint', () => ({
  setWindowTint: jest.fn(),
  setWindowTintColour: jest.fn(),
}));
jest.mock('renderer/utils/knobDesign', () => ({
  KNOB_DESIGNS: [],
  setKnobDesignInBothWindows: jest.fn(),
  takeOffKnobDesignWhereWorn: jest.fn(),
}));
jest.mock('renderer/utils/sliderHandle', () => ({
  SLIDER_HANDLES: [],
  setSliderHandleInBothWindows: jest.fn(),
  takeOffSliderHandleWhereWorn: jest.fn(),
}));

/** Two pictures of different bytes, so an address is known by what it holds. */
const LEATHER = `data:image/webp;base64,${'UklGRlIAAABXRUJQ'.padEnd(96, 'B')}`;

/** A theme with a plate, a rack skin, window surfaces and a framed name, all on its pictures. */
const themePack = (version: number): ILookPack => {
  const read = readLookPack(
    JSON.stringify({
      format: 'fluideq-look-pack',
      schema: 1,
      id: 'leather-test',
      kind: 'theme',
      version,
      names: { en: 'Leather test' },
      pictures: { grain: TILE, screw: TILE, leather: LEATHER },
      rack: { dark: plate('#2a1a10'), light: plate('#f0e0d0') },
      theme: {
        shade: 30,
        surfaces: {
          ground: {
            strength: 0.3,
            layers: [{ picture: 'leather', width: 64, height: 64 }],
          },
        },
        frame: {
          header: { form: 'rail' },
          rim: {
            style: 'bevel',
            fitting: { picture: 'screw', size: 9, inset: 5 },
          },
          dark: {
            header: { material: true },
            name: {
              stops: ['#fff0dc', '#6a3412'],
              texture: {
                picture: 'leather',
                width: 64,
                height: 64,
                strength: 0.5,
              },
            },
          },
        },
      },
    }),
  );
  if (!read.ok) {
    throw new Error(`refused: ${read.reason}`);
  }
  return read.pack;
};

const SHEETS = [
  'look-pack-theme-plate',
  'look-pack-rack-skin',
  'look-pack-window-surfaces',
  'look-pack-theme-frame',
];

const sheetText = () =>
  SHEETS.map((id) => document.getElementById(id)?.textContent ?? '').join('\n');

/** Each address made, by the bytes of the picture it holds. */
const made = new Map<string, Blob>();
const revoked: string[] = [];
let pack = themePack(1);

beforeAll(() => {
  let count = 0;
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: (blob: Blob) => {
      count += 1;
      const url = `blob:fluideq/${count}`;
      made.set(url, blob);
      return url;
    },
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: (url: string) => revoked.push(url),
  });
  jest
    .mocked(ownedLookPack)
    .mockImplementation((id) => (id === pack.id ? pack : undefined));
});

afterAll(() => {
  Reflect.deleteProperty(URL, 'createObjectURL');
  Reflect.deleteProperty(URL, 'revokeObjectURL');
});

/** jsdom's Blob reads through a FileReader only. */
const bytesOf = (blob: Blob) =>
  new Promise<Uint8Array>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const { result } = reader;
      if (result instanceof ArrayBuffer) {
        resolve(new Uint8Array(result));
      } else {
        reject(new Error('no bytes read'));
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(blob);
  });
const decoded = (data: string) =>
  Uint8Array.from(atob(data.slice(data.indexOf(',') + 1)), (c) =>
    c.charCodeAt(0),
  );

describe("a worn theme's pictures", () => {
  it('reach every sheet as one short address per picture, never as their data', async () => {
    wearWindowTheme('leather-test');
    const text = sheetText();
    // Positive control: every sheet the theme draws is on the document.
    SHEETS.forEach((id) =>
      expect(document.getElementById(id)?.textContent).toBeTruthy(),
    );
    expect(text).not.toContain('data:image');
    // One address per picture of the pack, shared by every sheet.
    expect(made.size).toBe(3);
    const used = new Set(text.match(/blob:fluideq\/\d+/g));
    expect(used).toEqual(new Set(made.keys()));
    // Each address holds the picture's own bytes and type.
    const leather = [...made.entries()].find(
      ([, blob]) => blob.type === 'image/webp',
    );
    expect(leather).toBeDefined();
    const [leatherUrl, leatherBlob] = leather ?? ['', new Blob([])];
    expect(await bytesOf(leatherBlob)).toEqual(decoded(LEATHER));
    // The plate's skin and the window's ground draw the same address.
    expect(text).toContain(`url("${leatherUrl}") 0% 0% / 64px 64px repeat`);
  });

  it("gives the theme's name in the title bar the same address", () => {
    const { result } = renderHook(() => useWornThemeName());
    const leather = [...made.entries()].find(
      ([, blob]) => blob.type === 'image/webp',
    );
    expect(result.current?.pictures.leather).toBe(leather?.[0]);
  });

  it('makes new addresses for a new version and lets the old ones go', () => {
    const before = new Set(made.keys());
    pack = themePack(2);
    // The Store's word that the pack changed, which every drawer hears.
    jest.mocked(watchLookStore).mock.calls.forEach(([listener]) => listener());
    const text = sheetText();
    const now = new Set(text.match(/blob:fluideq\/\d+/g));
    expect(now.size).toBe(3);
    now.forEach((url) => expect(before.has(url)).toBe(false));
    expect(new Set(revoked)).toEqual(before);
  });

  it('lets every address go when the theme comes off', () => {
    const worn = new Set(sheetText().match(/blob:fluideq\/\d+/g));
    revoked.length = 0;
    takeOffWindowTheme();
    SHEETS.forEach((id) => expect(document.getElementById(id)).toBeNull());
    expect(new Set(revoked)).toEqual(worn);
  });
});

describe("a knobs-and-sliders pack's sheet", () => {
  const packSheet = () =>
    document.querySelector('style[data-controls-pack="test-brass"]')
      ?.textContent ?? null;

  it('points at one address per picture, and goes when the next sheet comes', () => {
    made.clear();
    revoked.length = 0;
    const brass = controlsPack();
    const first = renderHook(() => useControlsPackSheet(brass));
    const second = renderHook(() => useControlsPackSheet(brass));
    const text = packSheet() ?? '';
    expect(text).toContain('mask-image: url("blob:fluideq/');
    expect(text).not.toContain('data:image');
    // Two drawers of one pack, one set of addresses.
    expect(made.size).toBe(Object.keys(brass.pictures).length);
    first.unmount();
    expect(revoked).toEqual([]);
    // Nobody draws it now, and it stays: taken out here, it restyled the
    // whole window in the middle of React's commit.
    second.unmount();
    expect(packSheet()).toBe(text);
    expect(revoked).toEqual([]);
    const brassAddresses = new Set(made.keys());
    const next = renderHook(() =>
      useControlsPackSheet({ ...controlsPack(), id: 'test-copper' }),
    );
    expect(packSheet()).toBeNull();
    expect(new Set(revoked)).toEqual(brassAddresses);
    next.unmount();
  });

  it('is one at most of those nobody draws, when a page of them closes', () => {
    const left = () =>
      document.querySelectorAll('style[data-controls-pack]').length;
    const page = ['one', 'two', 'three', 'four', 'five'].map((id) =>
      renderHook(() =>
        useControlsPackSheet({ ...controlsPack(), id: `test-${id}` }),
      ),
    );
    expect(left()).toBe(5);
    revoked.length = 0;
    page.forEach((drawn) => drawn.unmount());
    expect(left()).toBe(1);
    expect(revoked).toHaveLength(
      4 * Object.keys(controlsPack().pictures).length,
    );
  });
});
