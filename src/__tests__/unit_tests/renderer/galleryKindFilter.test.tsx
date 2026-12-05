/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The gallery's scene type (fluideq-premium 0130). Desktop wallpapers are
 * FluidWallpapers' (Ivan, 2026-12-04): published there and kept on the
 * server, they never show in FluidEQ. Every list the window asks — the
 * gallery, a maker's page and its "More by", the look picker's count, the
 * pictures behind Get Plus — asks for the scenes made for FluidEQ alone, and
 * the gallery offers no switch to list wallpapers beside them.
 */

import '@testing-library/jest-dom';
import { act, render, renderHook, screen } from '@testing-library/react';
import type { IGalleryQuery, IGalleryScene } from 'common/plusGallery';
import type { TGalleryListOutcome } from 'main/ipc/plusGallery';
import { cardTagLabel, categoriesLabel } from 'renderer/plus/GalleryParts';
import GalleryToolbar from 'renderer/plus/GalleryToolbar';
import {
  browseQuery,
  galleryListKey,
  resetGalleryStore,
  useGalleryList,
} from 'renderer/plus/galleryStore';
import { resetPlusNavigation } from 'renderer/plus/plusNavigation';
import { I18nProvider } from 'renderer/utils/I18nContext';

const t = (key: string) =>
  (
    ({
      'plus.card.wallpaper': 'Wallpaper',
      'plus.category.cities': 'Cities',
      'plus.category.water': 'Water',
    }) as Record<string, string>
  )[key] ?? key;

/** Every ask of the list, answered when the test says. */
let asks: Array<{
  query: IGalleryQuery;
  answer: (outcome: TGalleryListOutcome) => void;
}>;

beforeEach(() => {
  resetGalleryStore();
  resetPlusNavigation();
  asks = [];
  window.electron = {
    ipcRenderer: {
      listGallery: (query: IGalleryQuery) =>
        new Promise<TGalleryListOutcome>((resolve) => {
          asks.push({ query, answer: resolve });
        }),
    },
  } as unknown as typeof window.electron;
});

describe('what every list asks for', () => {
  it('asks the gallery for the scenes made for FluidEQ alone', async () => {
    const query = browseQuery({ sort: 'new', text: '' }, '', true);
    renderHook(() => useGalleryList(query));
    expect(asks.map((ask) => ask.query)).toEqual([
      { sort: 'new', kind: 'fluideq', offset: 0 },
    ]);
    await act(async () =>
      asks[0].answer({ ok: true, scenes: [], more: false }),
    );
  });

  it("asks a maker's page the same, which named no type of its own", async () => {
    // A maker's page and "More by" ask by author alone: before the store
    // added the type itself, a member's FluidWallpapers wallpapers showed
    // there beside their scenes.
    renderHook(() => useGalleryList({ sort: 'liked', authorId: 'maker-1' }));
    expect(asks[0].query).toEqual({
      sort: 'liked',
      authorId: 'maker-1',
      kind: 'fluideq',
      offset: 0,
    });
    await act(async () =>
      asks[0].answer({ ok: true, scenes: [], more: false }),
    );
  });

  it('asks the next page for the same type', async () => {
    const list = renderHook(() => useGalleryList({ sort: 'new' }));
    await act(async () =>
      asks[0].answer({
        ok: true,
        scenes: [{ lookId: 'member:a/one' } as IGalleryScene],
        more: true,
      }),
    );
    act(() => list.result.current.loadMore());
    expect(asks[1].query).toEqual({ sort: 'new', kind: 'fluideq', offset: 1 });
    await act(async () =>
      asks[1].answer({ ok: true, scenes: [], more: false }),
    );
  });

  it('keeps one list for one question, as before', () => {
    // The control on the key: what the list is asked still tells lists apart.
    expect(galleryListKey({ sort: 'new' })).toBe(
      galleryListKey(browseQuery({ sort: 'new', text: '' }, '', true)),
    );
    expect(galleryListKey({ sort: 'new' })).not.toBe(
      galleryListKey({ sort: 'new', category: 'cities' }),
    );
  });
});

describe('the gallery toolbar', () => {
  it('offers no switch to list desktop wallpapers', () => {
    render(
      <I18nProvider>
        <GalleryToolbar
          filters={{ sort: 'new', text: '' }}
          onFilters={jest.fn()}
          onMine={jest.fn()}
          signedIn
        />
      </I18nProvider>,
    );
    expect(
      screen.queryByRole('button', { name: /wallpapers/i }),
    ).not.toBeInTheDocument();
    // Control: the toolbar itself drew, categories and all.
    expect(
      screen.getByRole('group', { name: 'Categories' }),
    ).toBeInTheDocument();
  });
});

describe("a wallpaper in a member's own scenes", () => {
  // One account publishes from both apps, and "Your scenes" lists everything
  // the member sent, a wallpaper made in FluidWallpapers included: it says
  // what it is there.
  const scene = (wallpaper: boolean) =>
    ({
      category: 'cities',
      category2: 'water',
      ...(wallpaper ? { wallpaper: true } : {}),
    }) as Pick<IGalleryScene, 'category' | 'category2' | 'wallpaper'>;

  it('says it is a wallpaper ahead of its category', () => {
    expect(cardTagLabel(t, scene(true))).toBe('Wallpaper · Cities');
    expect(categoriesLabel(t, scene(true))).toBe('Wallpaper · Cities · Water');
    // Control: a scene made for FluidEQ names its categories alone.
    expect(cardTagLabel(t, scene(false))).toBe('Cities');
    expect(categoriesLabel(t, scene(false))).toBe('Cities · Water');
  });
});
