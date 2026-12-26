/**
 * @jest-environment jsdom
 *
 * What Plus brings, down the Get Plus sheet's left side (Ivan, 2026-12-16,
 * "B escaparate"): the newest scenes, two window themes in Plus and one look
 * of each kind in Plus, each under the Store's own name. Never a look Plus
 * does not hold today.
 */

import '@testing-library/jest-dom';
import { cleanup, render, screen } from '@testing-library/react';
import type { ILookListing } from 'common/lookStore';
import PlusShowcase from 'renderer/plus/PlusShowcase';

const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.now();

const mockLooks: { listing: ILookListing[]; scenes: { lookId: string }[] } = {
  listing: [],
  scenes: [],
};

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({ locale: 'en', t: (key: string) => key }),
}));
jest.mock('renderer/utils/windowSide', () => ({ useLightWindow: () => false }));
jest.mock('renderer/store/useLookPreview', () => ({
  useLookPreview: () => undefined,
}));
jest.mock('renderer/store/lookStoreState', () => ({
  defaultThemeId: () => 'blued-steel',
  useLookStore: () => ({ listing: mockLooks.listing }),
}));
jest.mock('renderer/plus/galleryStore', () => ({
  useGalleryList: () => ({ list: { scenes: mockLooks.scenes } }),
}));
jest.mock('renderer/plus/GalleryParts', () => ({
  ScenePicture: ({ scene }: { scene: { lookId: string } }) => (
    <span data-scene={scene.lookId} />
  ),
}));

const look = (
  id: string,
  kind: ILookListing['kind'],
  change: Partial<ILookListing> = {},
): ILookListing => ({
  id,
  kind,
  version: 1,
  price: 1,
  names: { en: `name-${id}` },
  previews: [{ sha12: 'aaaaaaaaaaaa', width: 640, height: 400, side: 'dark' }],
  parts: [],
  owned: false,
  onSale: true,
  soldSince: NOW - 40 * DAY,
  plusFrom: NOW - DAY,
  ...change,
});

afterEach(() => {
  cleanup();
  mockLooks.listing = [];
  mockLooks.scenes = [];
});

it('shows three of the newest scenes, two themes in Plus, and one look of each kind', () => {
  mockLooks.scenes = ['s1', 's2', 's3', 's4', 's5'].map((lookId) => ({
    lookId,
  }));
  mockLooks.listing = [
    look('t1', 'theme'),
    look('t2', 'theme'),
    look('t3', 'theme'),
    look('k1', 'knob'),
    look('k2', 'knob'),
    look('r1', 'rack'),
    look('w1', 'wave'),
  ];
  render(<PlusShowcase />);
  expect(document.querySelectorAll('[data-scene]')).toHaveLength(3);
  expect(screen.getByText('name-t1')).toBeInTheDocument();
  expect(screen.getByText('name-t2')).toBeInTheDocument();
  expect(screen.queryByText('name-t3')).toBeNull();
  // One of each kind, under the Store's name for the kind, in layout order.
  const kinds = [
    ...document.querySelectorAll('.plus-showcase__look .plus-showcase__name'),
  ].map((name) => name.textContent);
  expect(kinds).toEqual([
    'lookStore.place.rack',
    'lookStore.place.knobs',
    'lookStore.place.waves',
  ]);
});

it('never shows a look Plus does not hold today', () => {
  mockLooks.listing = [
    look('soon', 'theme', { plusFrom: NOW + 10 * DAY }),
    look('never', 'knob', { plusFrom: undefined }),
    look('in', 'slider'),
  ];
  render(<PlusShowcase />);
  expect(screen.queryByText('name-soon')).toBeNull();
  expect(screen.queryByText('lookStore.place.theme')).toBeNull();
  expect(screen.queryByText('lookStore.place.knobs')).toBeNull();
  expect(screen.getByText('lookStore.place.sliders')).toBeInTheDocument();
});

it('shows nothing of a kind with nothing to show, scenes included', () => {
  render(<PlusShowcase />);
  expect(document.querySelector('.plus-showcase__kind')).toBeNull();
});
