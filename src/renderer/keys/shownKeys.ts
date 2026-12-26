/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TFeature } from 'common/features';
import type { TranslationKey } from 'common/i18n';
import type { TWorkspaceTab } from '../workspaceTabs';
import {
  ENGINE_KEY_ROW,
  KEY_PLACES,
  type IKeyPlace,
  type TKeyPlaceId,
} from './keyTable';
import {
  comboText,
  showAccelerator,
  showCombo,
  type IKeyWriter,
  type IShownCombo,
  type TKeyId,
} from './keyWriting';

/**
 * The table as the list shows it: in the reader's language, on the reader's
 * keyboard, the page they are on first.
 */

export interface IShownRow {
  /** The row's own name in the table. */
  id: string;
  say: string;
  combos: readonly IShownCombo[];
  /** What the search reads: what it does, where, and its keys. */
  words: string;
}

export interface IShownPlace {
  id: TKeyPlaceId;
  name: string;
  /** Its keys are answered on the page being looked at. */
  isHere: boolean;
  rows: readonly IShownRow[];
}

/** The page on screen, as far as it decides which keys are answered. */
export interface IKeysPage {
  tab: TWorkspaceTab;
  /** The graph is drawn on it. */
  showsGraph: boolean;
  /** The Studio is what the Plus tab shows. */
  isStudio: boolean;
}

const HERE: Partial<Record<TWorkspaceTab, readonly TKeyPlaceId[]>> = {
  eq: ['bands'],
  dsp: ['dials', 'room'],
  mic: ['dials'],
  games: ['dials'],
  library: ['library'],
  karaoke: ['karaoke', 'maker'],
  community: ['plus'],
  forum: ['plus'],
};

/** Whose keys are answered on `page`, besides those answered everywhere. */
export const placesHere = ({
  tab,
  showsGraph,
  isStudio,
}: IKeysPage): readonly TKeyPlaceId[] => [
  ...(showsGraph ? (['graph'] as const) : []),
  ...(tab === 'community' && isStudio
    ? (['studio'] as const)
    : (HERE[tab] ?? [])),
];

/** Without accents or capitals: "gráfica" is found by "grafica". */
export const foldWords = (words: string): string =>
  words.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** As it is read on the page, and as people type it: "ctrl w", "ctrl+w". */
const writings = ({ caps }: IShownCombo): string[] =>
  [' ', '+', ''].map((between) =>
    foldWords(caps.map(({ text }) => text).join(between)),
  );

interface IShowKeys {
  writer: IKeyWriter;
  page: IKeysPage;
  /** The on/off key as main holds it, or '' for none. */
  engineKey: string;
  isPartOn: (part: TFeature) => boolean;
}

/** The page's own places, then what works everywhere, then the rest. */
export const showKeys = ({
  writer,
  page,
  engineKey,
  isPartOn,
}: IShowKeys): IShownPlace[] => {
  const here = placesHere(page);
  const rank = ({ id }: IKeyPlace) => {
    if (here.includes(id)) {
      return here.indexOf(id) - here.length;
    }
    return id === 'all' ? 0 : 1;
  };
  return KEY_PLACES.filter(({ part }) => part === undefined || isPartOn(part))
    .map((place, at) => ({ place, at }))
    .sort((a, b) => rank(a.place) - rank(b.place) || a.at - b.at)
    .map(({ place }) => {
      const name = writer.t(place.name);
      return {
        id: place.id,
        name,
        isHere: here.includes(place.id),
        rows: place.rows.map((row) => {
          const say = writer.t(row.say);
          const combos =
            row.say === ENGINE_KEY_ROW && engineKey !== ''
              ? [showAccelerator(engineKey, writer)]
              : row.combos.map((combo) => showCombo(combo, writer));
          return {
            id: row.say,
            say,
            combos,
            words: [
              foldWords(`${say} ${name}`),
              ...combos.flatMap(writings),
            ].join(' '),
          };
        }),
      };
    });
};

/**
 * The places with only the rows that speak of `query`; the empty ones go. A
 * combination written whole is asked for by itself: "ctrl+w" is also how
 * "Ctrl+Wheel" starts, and it brought the wheel's six rows along. A key alone
 * stays a word like any other, so "space" still finds Ctrl+Space.
 */
export const findKeys = (
  places: readonly IShownPlace[],
  query: string,
): readonly IShownPlace[] => {
  // "Ctrl + W", as the guide writes it, is "ctrl+w".
  const asked = foldWords(query.trim()).replace(/\s*\+\s*/g, '+');
  if (asked === '') {
    return places;
  }
  const isWhole = ({ combos }: IShownRow) =>
    combos.some(
      (combo) => combo.holds.length > 0 && writings(combo).includes(asked),
    );
  const speaks = places.some(({ rows }) => rows.some(isWhole))
    ? isWhole
    : ({ words }: IShownRow) => words.includes(asked);
  return places.flatMap((place) => {
    const rows = place.rows.filter(speaks);
    return rows.length === 0 ? [] : [{ ...place, rows }];
  });
};

const sameKeys = (some: readonly TKeyId[], others: ReadonlySet<TKeyId>) =>
  some.length === others.size && some.every((id) => others.has(id));

/** Whether a combination is pressed with exactly `held` down. */
export const goesWith = (
  { holds }: IShownCombo,
  held: ReadonlySet<TKeyId>,
): boolean => sameKeys(holds, held);

/**
 * What a key does, with `held` down: the place chosen in the list first, so
 * Space on the graph's page is the graph's and not the Karaoke Maker's. With
 * nothing held and nothing it does alone, everything it takes part in.
 */
export const rowsOfKey = (
  places: readonly IShownPlace[],
  chosen: TKeyPlaceId,
  id: TKeyId,
  held: ReadonlySet<TKeyId>,
): readonly IShownRow[] => {
  const rows = [
    ...places.filter((place) => place.id === chosen),
    ...places.filter((place) => place.id !== chosen),
  ].flatMap((place) => place.rows);
  const exact = rows.filter(({ combos }) =>
    combos.some((combo) => combo.press === id && goesWith(combo, held)),
  );
  if (exact.length > 0 || held.size > 0) {
    return exact;
  }
  return rows.filter(({ combos }) =>
    combos.some(({ press, holds }) => press === id || holds.includes(id)),
  );
};

/** How each place of the keyboard and the mouse is drawn. */
export interface IBoardLight {
  /** Does something by itself, or with what is held now. */
  lit: ReadonlySet<TKeyId>;
  /** Does something with another key held. */
  joined: ReadonlySet<TKeyId>;
}

/** A double click is a click, so the button it is made with is lit too. */
const partsOf = ({ press }: IShownCombo): readonly TKeyId[] =>
  press === 'doubleClick' ? ['click'] : [press];

/** Every key and mouse button `rows` are done with. */
export const keysOfRows = (
  rows: readonly Pick<IShownRow, 'combos'>[],
): ReadonlySet<TKeyId> =>
  new Set(
    rows.flatMap(({ combos }) =>
      combos.flatMap((combo) => [...partsOf(combo), ...combo.holds]),
    ),
  );

/** The keyboard's lights for `combos`, with `held` down. */
export const lightKeys = (
  combos: readonly IShownCombo[],
  held: ReadonlySet<TKeyId>,
): IBoardLight => {
  const lit = new Set<TKeyId>(held);
  const joined = new Set<TKeyId>();
  combos.forEach((combo) => {
    if (goesWith(combo, held)) {
      partsOf(combo).forEach((id) => lit.add(id));
    } else if (held.size === 0) {
      [...partsOf(combo), ...combo.holds].forEach((id) => joined.add(id));
    }
  });
  return { lit, joined };
};

/** One row's keys as a menu writes them beside its own row. */
export const keysTextOf = (
  say: TranslationKey,
  { t, isMac }: Pick<IKeyWriter, 't' | 'isMac'>,
): string => {
  const row = KEY_PLACES.flatMap(({ rows }) => rows).find(
    (each) => each.say === say,
  );
  const combo = row?.combos[0];
  return combo === undefined
    ? ''
    : comboText(
        showCombo(combo, { t, isMac, layout: undefined, cameraKey: 'ctrl' }),
        isMac,
      );
};
