/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TLookRefuse } from './lookPackRefuse';
import {
  isRecord,
  refuseUnknown,
  sizeOf,
  solidOf,
  tileOf,
  type ISheetTile,
} from './lookPackSheetParts';
import {
  parseSideWords,
  WORD_CONTRAST,
  worstWordOn,
  type IWords,
  type TWordSide,
} from './lookPackWords';

/**
 * WHICH ZONES LIE ON THE COMMON SHEET, AND WHICH ARE PANELS OF THEIR OWN (Ivan,
 * 2026-12-24, over Blueprint's one sheet: "no quiero que todos los temas quiten
 * los paneles, es ventana entera pero algunos temas necesitan mostrar los
 * panels"). A drawing is one paper; a rack is units and a console is modules.
 *
 * A zone a theme says nothing of is what it was before there were sheets: the
 * pane its frame gives it. One it names in `clear` lies on the sheet, and one
 * with a panel has a piece of the theme's material behind it, drawn under the
 * theme's own drawing (`WindowPanels.tsx`), which can put its fixings on it.
 */
export const PANEL_ZONES = [
  'title',
  'bar',
  'list',
  'centre',
  'side',
  'card',
  'player',
  'float',
] as const;
/** What can be a piece of its own: `float` is every menu and dialog. */
export type TPanelZone = (typeof PANEL_ZONES)[number];

/**
 * What can lie on the sheet: nothing that floats, and the left column too,
 * whose device is a piece of its own already and may stand without its pane.
 */
export const CLEAR_ZONES = [
  'title',
  'bar',
  'list',
  'centre',
  'side',
  'card',
  'player',
  'column',
] as const;
export type TClearZone = (typeof CLEAR_ZONES)[number];

/**
 * The three parts of a page, one pane of the frame's: said together or not at
 * all, or the pane's face would cover the one that was said.
 */
const PAGE_ZONES = ['bar', 'list', 'centre'] as const;

export interface ISheetPanel {
  ground: string;
  /** Written on it, where the sheet's own words are not. */
  words?: IWords;
  tile?: ISheetTile;
  /**
   * The line where it ends: the one it shares with its neighbour where they
   * touch, all round where there is a gap. The page and the side pane keep the
   * frame's rim and want none.
   */
  edge?: string;
  radius?: number;
  /** How far it stands in from its zone, on every side: the sheet shows. */
  gap?: number;
}

export type TSheetPanels = Partial<Record<TPanelZone, ISheetPanel>>;

const RADIUS = [0, 24] as const;
const GAP = [0, 12] as const;

const PARTS = ['ground', 'words', 'tile', 'edge', 'radius', 'gap'];
/**
 * What floats is written in the sheet's own words, wherever it opens, with the
 * corners and the edge of the theme's hand; a card has its room round it.
 */
const PARTS_OF: Partial<Record<TPanelZone, readonly string[]>> = {
  float: ['ground', 'tile'],
  card: ['ground', 'words', 'tile', 'edge', 'radius'],
};

const isPanelZone = (name: string): name is TPanelZone =>
  (PANEL_ZONES as readonly string[]).includes(name);

export const clearOf = (
  value: unknown,
  at: string,
  refuse: TLookRefuse,
): TClearZone[] => {
  if (value === undefined) {
    return [];
  }
  if (!Array.isArray(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return [];
  }
  value
    .filter((name) => !CLEAR_ZONES.some((zone) => zone === name))
    .forEach((name) => refuse({ at: `${at}.${name}`, wrong: 'not-known' }));
  return CLEAR_ZONES.filter((zone) => value.includes(zone));
};

const panelOf = (
  value: unknown,
  zone: TPanelZone,
  side: TWordSide,
  under: IWords,
  pictures: Record<string, string>,
  at: string,
  refuse: TLookRefuse,
): ISheetPanel | undefined => {
  if (!isRecord(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return undefined;
  }
  const parts = PARTS_OF[zone] ?? PARTS;
  refuseUnknown(value, parts, at, refuse);
  const has = (name: string) =>
    parts.includes(name) && value[name] !== undefined;
  const ground = solidOf(value.ground, `${at}.ground`, refuse);
  if (ground === undefined) {
    refuse({ at, wrong: 'incomplete' });
    return undefined;
  }
  const words = has('words')
    ? parseSideWords(value.words, side, `${at}.words`, refuse)
    : undefined;
  const worst = worstWordOn(ground, {
    sides: [side],
    words: { [side]: words ?? under },
  });
  if (worst.contrast < WORD_CONTRAST) {
    refuse({
      at: `${at}.words`,
      wrong: 'words-unreadable',
      on: `${at}.ground`,
      ...worst,
    });
    return undefined;
  }
  const tile = tileOf(value.tile, pictures, `${at}.tile`, refuse);
  const edge = has('edge')
    ? solidOf(value.edge, `${at}.edge`, refuse)
    : undefined;
  const measure = (name: 'radius' | 'gap', range: readonly [number, number]) =>
    !has(name)
      ? undefined
      : sizeOf(value[name], range, `${at}.${name}`, refuse);
  const radius = measure('radius', RADIUS);
  const gap = measure('gap', GAP);
  return {
    ground,
    ...(words === undefined ? {} : { words }),
    ...(tile === undefined ? {} : { tile }),
    ...(edge === undefined ? {} : { edge }),
    ...(radius === undefined ? {} : { radius }),
    ...(gap === undefined ? {} : { gap }),
  };
};

export const panelsOf = (
  value: unknown,
  side: TWordSide,
  words: IWords,
  pictures: Record<string, string>,
  at: string,
  refuse: TLookRefuse,
): TSheetPanels => {
  if (value === undefined) {
    return {};
  }
  if (!isRecord(value)) {
    refuse({ at, wrong: 'not-an-object' });
    return {};
  }
  refuseUnknown(value, PANEL_ZONES, at, refuse);
  // In their own order, so a card is read after the pane it stands on, whose
  // words are its own where it brings none.
  return PANEL_ZONES.reduce<TSheetPanels>((panels, zone) => {
    if (value[zone] === undefined) {
      return panels;
    }
    const under = (zone === 'card' ? panels.side?.words : undefined) ?? words;
    const panel = panelOf(
      value[zone],
      zone,
      side,
      under,
      pictures,
      `${at}.${zone}`,
      refuse,
    );
    return panel === undefined ? panels : { ...panels, [zone]: panel };
  }, {});
};

export interface ISaidZones {
  clear: TClearZone[];
  panels: TPanelZone[];
}

/**
 * What is drawn in the end, the same for every window ink the theme is worn
 * in: a zone said twice lies on the sheet, a panel one side has not got is on
 * neither, and a page said in part is the frame's whole.
 */
export const settleZones = (
  clear: readonly TClearZone[],
  sides: readonly { at: string; panels: TSheetPanels }[],
  at: string,
  refuse: TLookRefuse,
): ISaidZones => {
  const panels = PANEL_ZONES.filter((zone) => {
    const having = sides.filter((side) => side.panels[zone] !== undefined);
    if (having.length === 0) {
      return false;
    }
    if (clear.some((name) => name === zone)) {
      having.forEach((side) =>
        refuse({ at: `${side.at}.panels.${zone}`, wrong: 'not-a-choice' }),
      );
      return false;
    }
    const wanting = sides.filter((side) => side.panels[zone] === undefined);
    wanting.forEach((side) =>
      refuse({ at: `${side.at}.panels.${zone}`, wrong: 'incomplete' }),
    );
    return wanting.length === 0;
  });
  const isSaid = (zone: string) =>
    clear.some((name) => name === zone) || panels.some((name) => name === zone);
  const unsaid = PAGE_ZONES.filter((zone) => !isSaid(zone));
  if (unsaid.length === 0 || unsaid.length === PAGE_ZONES.length) {
    return { clear: [...clear], panels };
  }
  unsaid.forEach((zone) =>
    refuse({ at: `${at}.${zone}`, wrong: 'incomplete' }),
  );
  const isOfPage = (zone: string) => PAGE_ZONES.some((name) => name === zone);
  return {
    clear: clear.filter((zone) => !isOfPage(zone)),
    panels: panels.filter((zone) => !isOfPage(zone)),
  };
};

/** One side's panels, but for those that are not drawn. */
export const keepPanels = (
  panels: TSheetPanels,
  zones: readonly TPanelZone[],
): TSheetPanels =>
  Object.fromEntries(
    Object.entries(panels).filter(
      ([zone]) => isPanelZone(zone) && zones.includes(zone),
    ),
  );
