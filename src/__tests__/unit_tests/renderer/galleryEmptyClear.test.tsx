/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * @jest-environment jsdom
 */

/**
 * Every empty gallery page a filter made has the way back to every scene on
 * it (Ivan, 2026-12-16: "we need to add a clear filter if nothing shows"):
 * a category with nothing in it used to say so and leave the member there.
 */

import '@testing-library/jest-dom';
import { act, fireEvent, render, screen } from '@testing-library/react';
import GalleryView from 'renderer/plus/GalleryView';
import {
  OPENING_SORT,
  openGalleryCategory,
  resetPlusNavigation,
  setBrowseFilters,
  usePlusNavigation,
} from 'renderer/plus/plusNavigation';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));

const EMPTY = {
  scenes: [],
  loading: false,
  loaded: true,
  hasMore: false,
};

jest.mock('renderer/plus/galleryStore', () => ({
  ...jest.requireActual<object>('renderer/plus/galleryStore'),
  useGalleryList: () => ({
    list: EMPTY,
    reload: () => undefined,
    loadMore: () => undefined,
  }),
}));
jest.mock('renderer/plus/useNotMineList', () => ({
  __esModule: true,
  default: (list: unknown) => ({ list, loadMore: () => undefined }),
}));
jest.mock('renderer/plus/useGalleryLocalScenes', () => ({
  __esModule: true,
  default: () => new Map(),
}));
jest.mock('renderer/plus/gallerySeen', () => ({
  markGallerySeen: () => undefined,
}));
jest.mock('renderer/plus/PlusLapseCard', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('renderer/plus/PlusTrialEndedCard', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('renderer/plus/PlusGalleryHead', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('renderer/plus/StarterCard', () => ({
  __esModule: true,
  default: () => null,
}));

let filters: ReturnType<typeof usePlusNavigation>['filters'] | undefined;
function Filters() {
  ({ filters } = usePlusNavigation());
  return null;
}

beforeEach(() => {
  resetPlusNavigation();
});

it('offers every scene back from an empty category, and clears the filter', () => {
  act(() => openGalleryCategory('space'));
  render(
    <>
      <GalleryView me={undefined} />
      <Filters />
    </>,
  );
  expect(screen.getByText('plus.gallery.empty.category')).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: 'plus.gallery.empty.showAll' }),
  );
  expect(filters?.category).toBeUndefined();
  expect(filters?.text).toBe('');
});

it('takes a week order back to Newest', () => {
  act(() => setBrowseFilters({ sort: 'week-new', text: '' }));
  render(
    <>
      <GalleryView me={undefined} />
      <Filters />
    </>,
  );
  fireEvent.click(
    screen.getByRole('button', { name: 'plus.gallery.empty.showAll' }),
  );
  expect(filters?.sort).toBe(OPENING_SORT);
});

it('has no way back on the empty page no filter made', () => {
  // The control: Newest with nothing at all offers the Studio, not a filter.
  render(<GalleryView me={undefined} />);
  expect(screen.getByText('plus.gallery.empty.title')).toBeInTheDocument();
  expect(
    screen.queryByRole('button', { name: 'plus.gallery.empty.showAll' }),
  ).not.toBeInTheDocument();
});
