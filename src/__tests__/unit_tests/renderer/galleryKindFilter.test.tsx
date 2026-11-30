/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The gallery's type filter (fluideq-premium 0130). Ivan, 2026-11-29: a
 * visit opens on the scenes made for FluidEQ alone, and the "Live
 * wallpapers" switch lists FluidWallpapers' wallpapers beside them for the
 * rest of the visit; a wallpaper says so on its card.
 */

import '@testing-library/jest-dom';
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react';
import type { IGalleryQuery, IGalleryScene } from 'common/plusGallery';
import type { TGalleryListOutcome } from 'main/ipc/plusGallery';
import { cardTagLabel, categoriesLabel } from 'renderer/plus/GalleryParts';
import GalleryToolbar from 'renderer/plus/GalleryToolbar';
import {
  browseQuery,
  galleryListKey,
  OPENING_KIND,
  resetGalleryStore,
  useGalleryList,
} from 'renderer/plus/galleryStore';
import {
  plusTabOpened,
  resetPlusNavigation,
  setBrowseFilters,
  usePlusNavigation,
  type IBrowseFilters,
} from 'renderer/plus/plusNavigation';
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

const showToolbar = (filters: IBrowseFilters) => {
  const onFilters = jest.fn();
  const view = render(
    <I18nProvider>
      <GalleryToolbar
        filters={filters}
        onFilters={onFilters}
        onMine={jest.fn()}
      />
    </I18nProvider>,
  );
  return { onFilters, view };
};

const wallpapersSwitch = () =>
  screen.queryByRole('button', { name: 'Live wallpapers' });

describe('what the gallery asks for', () => {
  it('asks for the scenes made for FluidEQ as a visit opens, and every type with the switch on', () => {
    const opening = browseQuery({ sort: 'new', text: '' }, '', true);
    const both = browseQuery(
      { sort: 'new', text: '', wallpapers: true },
      '',
      true,
    );
    expect(opening).toEqual({ sort: 'new', kind: 'fluideq' });
    expect(both).toEqual({ sort: 'new' });
    // Two questions, two lists: the answer to one is never shown for the other.
    expect(galleryListKey(opening)).not.toBe(galleryListKey(both));
    // Turned off by hand it is the opening question again.
    expect(
      browseQuery({ sort: 'new', text: '', wallpapers: false }, '', true),
    ).toEqual(opening);
  });

  it('gives the lists outside the gallery the same question the gallery opens with', () => {
    expect(OPENING_KIND).toEqual({ kind: 'fluideq' });
  });

  it('opens every new visit on the scenes made for FluidEQ again', () => {
    const navigation = renderHook(() => usePlusNavigation());
    act(() => setBrowseFilters({ sort: 'new', text: '', wallpapers: true }));
    expect(navigation.result.current.filters.wallpapers).toBe(true);
    act(() => plusTabOpened());
    expect(navigation.result.current.filters.wallpapers).toBeUndefined();
  });
});

describe('the "Live wallpapers" switch', () => {
  it('is not offered until the server has shown it knows a scene’s type', async () => {
    showToolbar({ sort: 'new', text: '' });
    expect(wallpapersSwitch()).not.toBeInTheDocument();

    // A server before the type: rows with no type, and still no switch.
    const list = renderHook(() => useGalleryList({ sort: 'new' }));
    await act(async () =>
      asks[0].answer({ ok: true, scenes: [], more: false }),
    );
    expect(wallpapersSwitch()).not.toBeInTheDocument();

    // A server that answers types: the switch arrives, off.
    act(() => list.result.current.reload());
    await act(async () =>
      asks[1].answer({ ok: true, scenes: [], more: false, typed: true }),
    );
    expect(wallpapersSwitch()).toHaveAttribute('aria-pressed', 'false');
  });

  it('turns the wallpapers on and off, and a category pick keeps the choice', async () => {
    const list = renderHook(() => useGalleryList({ sort: 'new' }));
    await act(async () =>
      asks[0].answer({ ok: true, scenes: [], more: false, typed: true }),
    );
    list.unmount();
    const off = showToolbar({ sort: 'new', text: '' });
    fireEvent.click(screen.getByRole('button', { name: 'Live wallpapers' }));
    expect(off.onFilters).toHaveBeenLastCalledWith({
      sort: 'new',
      text: '',
      wallpapers: true,
    });
    off.view.unmount();

    const on = showToolbar({ sort: 'new', text: '', wallpapers: true });
    expect(wallpapersSwitch()).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(screen.getByRole('button', { name: 'Cities' }));
    expect(on.onFilters).toHaveBeenLastCalledWith({
      sort: 'new',
      text: '',
      category: 'cities',
      wallpapers: true,
    });
    fireEvent.click(screen.getByRole('button', { name: /Live wallpapers/ }));
    expect(on.onFilters).toHaveBeenLastCalledWith({
      sort: 'new',
      text: '',
      wallpapers: false,
    });
  });

  it('is shown while it is not where a visit opens, whatever the server has shown', () => {
    showToolbar({ sort: 'new', text: '', wallpapers: true });
    expect(wallpapersSwitch()).toHaveAttribute('aria-pressed', 'true');
  });

  it('stands outside the categories’ scrolling track, so it is never scrolled away', async () => {
    const list = renderHook(() => useGalleryList({ sort: 'new' }));
    await act(async () =>
      asks[0].answer({ ok: true, scenes: [], more: false, typed: true }),
    );
    list.unmount();
    showToolbar({ sort: 'new', text: '' });
    const categories = screen.getByRole('group', { name: 'Categories' });
    expect(categories).not.toContainElement(wallpapersSwitch());
    expect(wallpapersSwitch()?.closest('.gallery-switches')).not.toBeNull();
    // Control: the categories themselves are in the track.
    expect(categories).toContainElement(
      screen.getByRole('button', { name: 'Cities' }),
    );
  });
});

describe('a wallpaper on its card', () => {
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
