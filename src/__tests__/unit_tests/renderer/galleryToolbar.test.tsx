/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import { fireEvent, render, screen, within } from '@testing-library/react';
import {
  FLUIDEQ_CREATOR_ID,
  PLUS_CATEGORIES,
  type TCategoryCounts,
} from 'common/plusGallery';
import GalleryCategoryPicker from 'renderer/plus/GalleryCategoryPicker';
import { ScenePicture } from 'renderer/plus/GalleryParts';
import GalleryToolbar from 'renderer/plus/GalleryToolbar';
import type { IBrowseFilters } from 'renderer/plus/plusNavigation';
import { SceneStillsContext } from 'renderer/plus/scenePictures';
import { I18nProvider } from 'renderer/utils/I18nContext';

/**
 * The gallery's search, sort, own scenes and category chips, handed their
 * filters (`GalleryToolbar`): the gallery hands it the member's, Help's
 * drawing made-up ones.
 */

/** Undone after the case that asked for it, passed or failed. */
const undo: (() => void)[] = [];
const afterThis = (step: () => void) => undo.push(step);
afterEach(() => {
  undo.splice(0).forEach((step) => step());
});

const show = (filters: IBrowseFilters) => {
  const onFilters = jest.fn();
  const onMine = jest.fn();
  render(
    <I18nProvider>
      <GalleryToolbar filters={filters} onFilters={onFilters} onMine={onMine} />
    </I18nProvider>,
  );
  return { onFilters, onMine };
};

it('sorts, searches and opens the member’s own scenes', () => {
  const { onFilters, onMine } = show({ sort: 'liked', text: '' });
  fireEvent.click(screen.getByRole('button', { name: 'Newest' }));
  expect(onFilters).toHaveBeenLastCalledWith({ sort: 'new', text: '' });
  fireEvent.change(screen.getByRole('searchbox'), {
    target: { value: 'neon' },
  });
  expect(onFilters).toHaveBeenLastCalledWith({ sort: 'liked', text: 'neon' });
  fireEvent.click(screen.getByRole('button', { name: /Your scenes/ }));
  expect(onMine).toHaveBeenCalledTimes(1);
});

it('picks a category from the key’s panel, and the same one again lets it go', () => {
  const { onFilters } = show({ sort: 'week', text: 'sea', category: 'water' });
  // The key names the chosen category; its panel holds all twenty-two.
  fireEvent.click(screen.getByRole('button', { name: 'Water' }));
  const panel = screen.getByRole('dialog', { name: 'Categories' });
  expect(
    within(panel).getAllByRole('button', { pressed: false }).length,
  ).toBeGreaterThanOrEqual(21);
  fireEvent.click(within(panel).getByRole('button', { name: 'Nature' }));
  expect(onFilters).toHaveBeenLastCalledWith({
    sort: 'week',
    text: 'sea',
    category: 'nature',
  });
  fireEvent.click(screen.getByRole('button', { name: 'Water' }));
  fireEvent.click(
    within(screen.getByRole('dialog', { name: 'Categories' })).getByRole(
      'button',
      { name: 'Water' },
    ),
  );
  expect(onFilters).toHaveBeenLastCalledWith({ sort: 'week', text: 'sea' });
});

it('keeps the chosen app and "Not mine yet" when a category is picked', () => {
  const { onFilters } = show({
    sort: 'new',
    text: '',
    app: 'all',
    notMine: true,
  });
  fireEvent.click(screen.getByRole('button', { name: 'All categories' }));
  fireEvent.click(
    within(screen.getByRole('dialog', { name: 'Categories' })).getByRole(
      'button',
      { name: 'Anime' },
    ),
  );
  expect(onFilters).toHaveBeenLastCalledWith({
    sort: 'new',
    text: '',
    notMine: true,
    app: 'all',
    category: 'anime',
  });
});

// Help draws the gallery from stills the app ships: a picture in hand is
// shown at once, and nothing is fetched or drawn for it.
it('shows a scene picture already in hand, without asking for one', () => {
  const galleryPicture = jest.fn();
  const previewGalleryScene = jest.fn();
  Object.assign(window, {
    electron: { ipcRenderer: { galleryPicture, previewGalleryScene } },
  });
  afterThis(() => {
    delete (window as { electron?: unknown }).electron;
  });
  const { container } = render(
    <SceneStillsContext.Provider value={new Map([['help-scene', 'still.jpg']])}>
      <ScenePicture
        scene={{
          lookId: 'help-scene',
          authorId: FLUIDEQ_CREATOR_ID,
          sceneId: 'help-scene',
          version: 1,
        }}
      />
    </SceneStillsContext.Provider>,
  );
  expect(container.querySelector('img')).toHaveAttribute('src', 'still.jpg');
  expect(galleryPicture).not.toHaveBeenCalled();
  expect(previewGalleryScene).not.toHaveBeenCalled();
});

describe("the categories' panel", () => {
  const panel = (counts?: Partial<TCategoryCounts>) => {
    const onPick = jest.fn();
    render(
      <I18nProvider>
        <GalleryCategoryPicker
          category={undefined}
          counts={
            counts &&
            ({
              ...Object.fromEntries(PLUS_CATEGORIES.map((c) => [c, 0])),
              ...counts,
            } as TCategoryCounts)
          }
          onPick={onPick}
        />
      </I18nProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'All categories' }));
    return {
      onPick,
      dialog: screen.getByRole('dialog', { name: 'Categories' }),
    };
  };

  it('shows how many each holds, and dims the ones holding none', () => {
    const { dialog } = panel({ water: 3, nature: 1200 });
    const water = within(dialog).getByRole('button', { name: /Water/ });
    expect(water).toHaveTextContent('3');
    expect(water).not.toHaveClass('is-empty');
    expect(
      within(dialog).getByRole('button', { name: /Nature/ }),
    ).toHaveTextContent('1,200');
    expect(within(dialog).getByRole('button', { name: /Anime/ })).toHaveClass(
      'is-empty',
    );
  });

  it('shows no number at all before the counts arrive, and dims none', () => {
    const { dialog } = panel();
    expect(dialog.querySelectorAll('.gallery-categories__count')).toHaveLength(
      0,
    );
    expect(dialog.querySelectorAll('.is-empty')).toHaveLength(0);
    // Control: every category is still there to pick.
    expect(dialog.querySelectorAll('.gallery-categories__item')).toHaveLength(
      PLUS_CATEGORIES.length,
    );
  });

  it('finds a category by its name, says when none answers, and picks it', () => {
    const { dialog, onPick } = panel();
    const find = within(dialog).getByRole('searchbox', {
      name: 'Find a category',
    });
    fireEvent.change(find, { target: { value: 'WAT' } });
    expect(dialog.querySelectorAll('.gallery-categories__item')).toHaveLength(
      1,
    );
    fireEvent.click(within(dialog).getByRole('button', { name: /Water/ }));
    expect(onPick).toHaveBeenLastCalledWith('water');
    fireEvent.click(screen.getByRole('button', { name: 'All categories' }));
    const again = screen.getByRole('dialog', { name: 'Categories' });
    // The search was let go with the pick.
    expect(again.querySelectorAll('.gallery-categories__item')).toHaveLength(
      PLUS_CATEGORIES.length,
    );
    fireEvent.change(within(again).getByRole('searchbox'), {
      target: { value: 'zzz' },
    });
    expect(
      within(again).getByText('No category by that name'),
    ).toBeInTheDocument();
  });
});
