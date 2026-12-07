/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The look picker's Favourites (Ivan, 2026-12-07: "lets add a new tab
 * favorites", and the mockup approved the same day): a star on any style or
 * scene, kept on this computer, a place in the rail that shows what is
 * starred, and a star that leaves with the look it was on.
 */

import '@testing-library/jest-dom';
import { createRef } from 'react';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createDraftLook } from 'common/customLooks';
import { translate } from 'common/i18n';
import LookPickerBody from 'renderer/graph/LookPickerBody';
import {
  selectLooks,
  type TPickerPlace,
} from 'renderer/graph/lookPickerFilter';
import {
  buildStyleRows,
  favoriteKeyOfStyle,
  type IPlusRow,
  type IStyleRow,
} from 'renderer/graph/lookPickerRows';
import { deleteCustomLook, saveCustomLook } from 'renderer/utils/customLooks';
import { getSelectableLooks } from 'renderer/utils/graphStyle';
import { I18nProvider } from 'renderer/utils/I18nContext';
import {
  forgetLookFavorite,
  isLookFavorite,
  reloadLookFavoritesForTesting,
  toggleLookFavorite,
} from 'renderer/utils/lookFavorites';

const KEY = 'fluideq.lookFavorites';

const t = (
  key: Parameters<typeof translate>[1],
  vars?: Record<string, string | number>,
) => translate('en', key, vars);

const stylesIn = (palette: 'signal' | 'rainbow'): IStyleRow[] =>
  buildStyleRows(getSelectableLooks([], palette, [], []), t);

const analyzerIn = (palette: 'signal' | 'rainbow'): IStyleRow => {
  const row = stylesIn(palette).find(
    (entry) => entry.look.style === 'analyzer',
  );
  if (!row) {
    throw new Error('no Analyzer row');
  }
  return row;
};

const SCENES: readonly IPlusRow[] = [
  {
    id: 'scene-alpine',
    name: 'Alpine',
    swatch: ['#000000'],
    maker: 'fluideq',
    categories: ['nature'],
    locked: false,
    search: 'alpine',
  },
  {
    id: 'scene-reef',
    name: 'Reef Light',
    swatch: ['#000000'],
    maker: 'mine',
    categories: ['water'],
    locked: false,
    search: 'reef light',
  },
];

beforeEach(() => {
  window.localStorage.clear();
  reloadLookFavoritesForTesting();
});

describe('the star', () => {
  it('keeps a look newest first, on this computer, until it is pressed again', () => {
    toggleLookFavorite('scene-alpine');
    toggleLookFavorite('analyzer');
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '')).toEqual([
      'analyzer',
      'scene-alpine',
    ]);
    // Read back as a restart reads it.
    reloadLookFavoritesForTesting();
    expect(isLookFavorite('scene-alpine')).toBe(true);
    toggleLookFavorite('scene-alpine');
    expect(isLookFavorite('scene-alpine')).toBe(false);
    expect(isLookFavorite('analyzer')).toBe(true);
  });

  it('reads past anything stored that is not a list of names', () => {
    window.localStorage.setItem(KEY, '{"not":"a list"}');
    reloadLookFavoritesForTesting();
    expect(isLookFavorite('not')).toBe(false);
    window.localStorage.setItem(KEY, '[7, "", "scene-reef", "scene-reef"]');
    reloadLookFavoritesForTesting();
    // The control: the one good name in the same list is kept, once.
    expect(isLookFavorite('scene-reef')).toBe(true);
    toggleLookFavorite('scene-reef');
    expect(JSON.parse(window.localStorage.getItem(KEY) ?? '')).toEqual([]);
  });

  it('stays on a style whose palette is changed', () => {
    const signal = analyzerIn('signal');
    const rainbow = analyzerIn('rainbow');
    // The row's id carries the palette: a star kept under it was lost at
    // the palette toggle.
    expect(signal.id).not.toBe(rainbow.id);
    toggleLookFavorite(favoriteKeyOfStyle(signal));
    const favorites = new Set([favoriteKeyOfStyle(signal)]);
    const keep = (rows: IStyleRow[]) =>
      selectLooks(
        rows,
        [],
        new Map(),
        favorites,
        'favorites',
        'all',
        '',
      ).styles.map((row) => row.look.style);
    expect(keep(stylesIn('signal'))).toEqual(['analyzer']);
    expect(keep(stylesIn('rainbow'))).toEqual(['analyzer']);
  });

  it('leaves with a look the member deletes', () => {
    const look = createDraftLook('bars', 'rainbow', 'Mine');
    saveCustomLook(look);
    toggleLookFavorite(look.id);
    toggleLookFavorite('scene-alpine');
    deleteCustomLook(look.id);
    expect(isLookFavorite(look.id)).toBe(false);
    // The control: the other star is untouched.
    expect(isLookFavorite('scene-alpine')).toBe(true);
    forgetLookFavorite('scene-alpine');
    expect(isLookFavorite('scene-alpine')).toBe(false);
  });
});

describe('the Favourites place', () => {
  const STYLES = stylesIn('signal');

  const open = (place: TPickerPlace, onChoose = jest.fn()) =>
    render(
      <I18nProvider>
        <LookPickerBody
          value={STYLES[0].id}
          styleRows={STYLES}
          plusRows={SCENES}
          query=""
          place={place}
          from="all"
          view="grid"
          onQuery={jest.fn()}
          onPlace={jest.fn()}
          onFrom={jest.fn()}
          onSort={jest.fn()}
          onView={jest.fn()}
          onChoose={onChoose}
          searchRef={createRef<HTMLInputElement>()}
        />
      </I18nProvider>,
    );

  const region = (name: string) => within(screen.getByRole('region', { name }));

  it('says how to fill it while nothing is starred', () => {
    open('favorites');
    const favorites = region(t('graph.picker.favorites'));
    expect(favorites.getByText(t('graph.picker.noFavorites'))).toBeVisible();
    expect(
      favorites.getByText(t('graph.picker.noFavoritesHint')),
    ).toBeVisible();
  });

  it('holds the styles and scenes starred, the member’s own scenes too, and nothing else', () => {
    act(() => {
      toggleLookFavorite('scene-reef');
      toggleLookFavorite(favoriteKeyOfStyle(STYLES[1]));
    });
    open('favorites');
    const favorites = region(t('graph.picker.favorites'));
    expect(favorites.getByText('Reef Light')).toBeInTheDocument();
    expect(favorites.getByText(STYLES[1].name)).toBeInTheDocument();
    expect(favorites.queryByText('Alpine')).toBeNull();
    expect(favorites.queryByText(STYLES[0].name)).toBeNull();
    expect(favorites.getByRole('heading', { level: 3 })).toHaveTextContent(
      `${t('graph.picker.favorites')}2`,
    );
  });

  it('stars a tile from its own button, without choosing the look', () => {
    const onChoose = jest.fn();
    open('everything', onChoose);
    const star = screen.getByRole('button', {
      name: t('graph.picker.star', { name: 'Alpine' }),
    });
    expect(star).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(star);
    expect(isLookFavorite('scene-alpine')).toBe(true);
    expect(onChoose).not.toHaveBeenCalled();
    expect(
      screen.getByRole('button', {
        name: t('graph.picker.unstar', { name: 'Alpine' }),
      }),
    ).toHaveAttribute('aria-pressed', 'true');
  });
});
