/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ILookPack } from '../../common/lookPack';
import type { ISheetSkin, IThemeSheet } from '../../common/lookPackSheet';
import {
  PANEL_ZONES,
  type ISheetPanel,
  type TPanelZone,
} from '../../common/lookPackSheetPanels';
import type { ISheetTile } from '../../common/lookPackSheetParts';
import { hexLuminance, type TWordSide } from '../../common/lookPackWords';
import { coverFaceOn } from '../utils/coverTile';
import { takePackPictures } from './packPictureUrls';

/**
 * The worn theme's sheet on the document (`ThemeSheet.scss`, read through
 * `--sheet-*` and the root's `data-sheet-*`): the colours are the pack's
 * checked ones and the picture's address is the app's own, so nothing of the
 * pack reaches the sheet as text.
 */

const SHEET_ID = 'look-pack-theme-sheet';

type TPictures = Readonly<Record<string, string>>;

const tileLayer = (tile: ISheetTile, pictures: TPictures): string =>
  `url("${pictures[tile.picture]}") 0 0 / ${tile.width}px ${tile.height}px`;

/**
 * Where a panel that touches its neighbours ends: on the side they share, once
 * and not by both. The page and the side pane end in the frame's own rim.
 */
const SHARED_EDGE: Record<TPanelZone, string | undefined> = {
  title: '0 -1px 0',
  bar: '0 -1px 0',
  list: '-1px 0 0',
  centre: undefined,
  side: undefined,
  card: '0 0 0 1px',
  player: '0 1px 0',
  float: undefined,
};

const edgeOf = (zone: TPanelZone, { edge, gap }: ISheetPanel): string => {
  const at = gap ? '0 0 0 1px' : SHARED_EDGE[zone];
  return edge && at ? `inset ${at} ${edge}` : 'none';
};

/**
 * How light the accent may be as words on a ground: an OKLCH lightness from
 * and to. The accent is the window's Tint and no recipe says it, so on a panel
 * of a middle tone the site's address and a song's rate stood at 2.7:1 however
 * well the panel's own words read. Past the 4.5:1 words need, because a
 * colour's lightness is only near the cube root of its luminance.
 */
const ACCENT_CONTRAST = 5.5;
const accentLines = (ground: string, side: TWordSide): string[][] => {
  const under = hexLuminance(ground) + 0.05;
  const reads =
    side === 'dark' ? under * ACCENT_CONTRAST : under / ACCENT_CONTRAST;
  const edge = Math.cbrt(Math.min(1, Math.max(0, reads - 0.05))).toFixed(3);
  return [
    ['accent-from', side === 'dark' ? edge : '0'],
    ['accent-to', side === 'dark' ? '1' : edge],
  ];
};

/** The square of a song with no cover, on a ground (`coverTile.ts`). */
const coverLines = (ground: string, ink: string): string[][] =>
  Object.entries(coverFaceOn(ground, ink)).map(([name, value]) => [
    `cover-${name}`,
    value.toFixed(4),
  ]);

const panelLines = (
  zone: TPanelZone,
  panel: ISheetPanel,
  { words, panels }: ISheetSkin,
  pictures: TPictures,
  side: TWordSide,
): string[][] => {
  const written =
    panel.words ?? (zone === 'card' ? panels?.side?.words : undefined) ?? words;
  return [
    ['ground', panel.ground],
    [
      'tile',
      panel.tile
        ? tileLayer(panel.tile, pictures)
        : 'linear-gradient(transparent 0 0)',
    ],
    ['edge', edgeOf(zone, panel)],
    ['radius', `${panel.radius ?? 0}px`],
    ['gap', `${panel.gap ?? 0}px`],
    ['text', written.text],
    ['text-muted', written.muted],
    ['text-faint', written.faint],
    ...accentLines(panel.ground, side),
    ...coverLines(panel.ground, written.text),
  ].map(([name, value]) => [`panel-${zone}-${name}`, value]);
};

const skinLines = (
  skin: ISheetSkin,
  pictures: TPictures,
  side: TWordSide,
): string => {
  const { ground, words, tile, line, mark, well, corner, panels = {} } = skin;
  // What floats is one thing, said as an ink or as a whole panel.
  const floats = panels.float ?? { ground: skin.float, tile };
  return [
    ['ground', ground],
    ['text', words.text],
    ['text-muted', words.muted],
    ['text-faint', words.faint],
    ['tile', tile ? tileLayer(tile, pictures) : 'none'],
    ['line', line],
    ['mark', mark],
    ['well', well],
    ['float', floats.ground],
    ['float-tile', floats.tile ? tileLayer(floats.tile, pictures) : 'none'],
    ['corner', corner ?? 'transparent'],
    ...accentLines(ground, side),
    ...coverLines(ground, words.text),
  ]
    .map(([name, value]) => [`sheet-${name}`, value])
    .concat(
      PANEL_ZONES.flatMap((zone) => {
        const panel = panels[zone];
        return panel ? panelLines(zone, panel, skin, pictures, side) : [];
      }),
    )
    .map(([name, value]) => `--${name}: ${value};`)
    .join(' ');
};

/** The sheet's sides: a window whose ink it has no skin for wears none. */
export const themeSheetCss = (
  { dark, light }: IThemeSheet,
  pictures: TPictures,
): string =>
  [
    dark &&
      `:root[data-theme-sheet]:not([data-window-ink='dark']) { ${skinLines(dark, pictures, 'dark')} }`,
    light &&
      `:root[data-theme-sheet][data-window-ink='dark'] { ${skinLines(light, pictures, 'light')} }`,
  ]
    .filter(Boolean)
    .join('\n');

/** The zones that are panels, whichever window ink it is worn in. */
export const panelsOfSheet = ({ dark, light }: IThemeSheet): TPanelZone[] =>
  PANEL_ZONES.filter((zone) => (dark ?? light)?.panels?.[zone] !== undefined);

const NO_PANELS: readonly TPanelZone[] = [];
let panelled = NO_PANELS;
const hearers = new Set<() => void>();

/** The worn sheet's panels, for whoever lays them behind their zones. */
export const wornPanels = (): readonly TPanelZone[] => panelled;
export const subscribeToPanels = (heard: () => void) => {
  hearers.add(heard);
  return () => {
    hearers.delete(heard);
  };
};

const sayPanels = (zones: readonly TPanelZone[]) => {
  if (zones.join() !== panelled.join()) {
    panelled = zones;
    hearers.forEach((heard) => heard());
  }
};

let drawn: string | undefined;
let release: (() => void) | undefined;

export default function drawThemeSheet(pack: ILookPack | undefined) {
  if (typeof document === 'undefined') {
    return;
  }
  const recipe = pack?.theme?.sheet;
  const next = pack && recipe ? `${pack.id}@${pack.version}` : undefined;
  if (next === drawn) {
    return;
  }
  drawn = next;
  const root = document.documentElement;
  delete root.dataset.themeSheet;
  delete root.dataset.sheetSet;
  delete root.dataset.sheetSides;
  delete root.dataset.sheetClear;
  delete root.dataset.sheetSaid;
  let sheet = document.getElementById(SHEET_ID);
  if (!pack || !recipe) {
    sheet?.remove();
    release?.();
    release = undefined;
    sayPanels(NO_PANELS);
    return;
  }
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = SHEET_ID;
    document.head.append(sheet);
  }
  // The variables before the root says there is a sheet, so that no control
  // is seen drawn in a line that is not there yet.
  const pictures = takePackPictures(pack);
  sheet.textContent = themeSheetCss(recipe, pictures.urls);
  release?.();
  release = pictures.release;
  if (recipe.set) {
    root.dataset.sheetSet = recipe.set;
  }
  root.dataset.sheetSides = [recipe.dark && 'dark', recipe.light && 'light']
    .filter(Boolean)
    .join(' ');
  // Which zones lie on it, and with those the ones that are panels: every one
  // the window takes its own face from.
  const { clear = [] } = recipe;
  const panels = panelsOfSheet(recipe);
  root.dataset.sheetClear = clear.join(' ');
  root.dataset.sheetSaid = [...clear, ...panels].join(' ');
  root.dataset.themeSheet = pack.id;
  sayPanels(panels);
}
