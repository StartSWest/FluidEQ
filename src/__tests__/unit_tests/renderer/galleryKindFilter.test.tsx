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
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  within,
} from '@testing-library/react';
import {
  parseGalleryRow,
  type IGalleryQuery,
  type IGalleryScene,
} from 'common/plusGallery';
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
import { catalogRow } from '../../utils/sceneCatalogFixtures';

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

  it("asks FluidWallpapers' scenes alone, or every app's, when the gallery's choice says so", async () => {
    const wallpapers = browseQuery(
      { sort: 'new', text: '', app: 'wallpaper' },
      '',
      true,
    );
    const both = browseQuery({ sort: 'new', text: '', app: 'all' }, '', true);
    renderHook(() => useGalleryList(wallpapers));
    renderHook(() => useGalleryList(both));
    expect(asks.map((ask) => ask.query)).toEqual([
      { sort: 'new', kind: 'wallpaper', offset: 0 },
      { sort: 'new', offset: 0 },
    ]);
    // Three questions, three lists: the app is part of the list's key.
    expect(
      new Set([
        galleryListKey(wallpapers),
        galleryListKey(both),
        galleryListKey(browseQuery({ sort: 'new', text: '' }, '', true)),
      ]).size,
    ).toBe(3);
    await act(async () => {
      asks.forEach((ask) => ask.answer({ ok: true, scenes: [], more: false }));
    });
  });

  it("keeps the first page's category counts for the whole list", async () => {
    const query = browseQuery({ sort: 'new', text: '' }, '', true);
    const { result } = renderHook(() => useGalleryList(query));
    const counts = { water: 2, nature: 1 } as unknown as NonNullable<
      Extract<TGalleryListOutcome, { ok: true }>['counts']
    >;
    const first = parseGalleryRow(catalogRow('first'));
    await act(async () =>
      asks[0].answer({
        ok: true,
        scenes: first ? [first] : [],
        more: true,
        counts,
      }),
    );
    expect(result.current.list.counts).toBe(counts);
    act(() => result.current.loadMore());
    // The next page, not the first asked again.
    expect(asks[1].query.offset).toBe(1);
    await act(async () =>
      asks[1].answer({ ok: true, scenes: [], more: false }),
    );
    expect(result.current.list.counts).toBe(counts);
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
  // FluidWallpapers' scenes again, behind a choice of app (Ivan, 2026-12-16:
  // "so it seems fluidwallaper scenes not showing in here? we need a filter
  // to show them"); FluidEQ's own stays what the gallery opens on.
  it("opens on FluidEQ's scenes and offers FluidWallpapers', or both", () => {
    const onFilters = jest.fn();
    render(
      <I18nProvider>
        <GalleryToolbar
          filters={{ sort: 'new', text: '', category: 'water' }}
          onFilters={onFilters}
          signedIn
        />
      </I18nProvider>,
    );
    // One key with its menu, beside the categories' (2026-12-17).
    const pick = (name: string) => {
      fireEvent.click(screen.getByRole('button', { name: /^Made for: / }));
      const menu = screen.getByRole('menu', { name: 'Made for' });
      fireEvent.click(within(menu).getByRole('menuitemradio', { name }));
    };
    expect(
      screen.getByRole('button', { name: 'Made for: FluidEQ' }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Made for: / }));
    expect(
      within(screen.getByRole('menu', { name: 'Made for' })).getByRole(
        'menuitemradio',
        { name: 'FluidEQ' },
      ),
    ).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('button', { name: /^Made for: / }));
    pick('FluidWallpapers');
    expect(onFilters).toHaveBeenLastCalledWith({
      sort: 'new',
      text: '',
      category: 'water',
      app: 'wallpaper',
    });
    pick('All');
    expect(onFilters).toHaveBeenLastCalledWith({
      sort: 'new',
      text: '',
      category: 'water',
      app: 'all',
    });
    pick('FluidEQ');
    expect(onFilters).toHaveBeenLastCalledWith({
      sort: 'new',
      text: '',
      category: 'water',
      app: undefined,
    });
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
