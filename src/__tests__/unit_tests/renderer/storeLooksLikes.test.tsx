/**
 * @jest-environment jsdom
 *
 * Likes in the Store (Ivan, 2026-12-25: "los mas gustados etc son los que
 * salen en destacados"): the heart on a card and a look's page, a shelf's two
 * orders, and Featured once people like looks. What was there before the
 * first like, and against a server that keeps none, is the control.
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import type { ILookLikes } from 'common/lookLikes';
import type { ILookListing, TLookStoreOutcome } from 'common/lookStore';
import type { IGalleryScene } from 'common/plusGallery';
import { setGalleryNotice } from 'renderer/plus/galleryActions';
import StoreLooks from 'renderer/store/StoreLooks';
import {
  noteStoreRailPress,
  refreshLookStore,
} from 'renderer/store/lookStoreState';

const gallery: { scenes: IGalleryScene[] } = { scenes: [] };
jest.mock('renderer/plus/galleryStore', () => ({
  ...jest.requireActual<object>('renderer/plus/galleryStore'),
  useGalleryList: () => ({
    list: { ...gallery, loaded: true, more: false, loading: false },
    loadMore: jest.fn(),
    reload: jest.fn(),
  }),
  refreshGalleryOnShow: jest.fn(),
}));

const DAY = 24 * 60 * 60 * 1000;
/** `days` on sale; its likes in all and in the last 30 days, or none said. */
const look = (
  id: string,
  kind: ILookListing['kind'],
  days: number,
  likes?: [number, number],
): ILookListing => ({
  id,
  kind,
  version: 1,
  price: 1,
  names: { en: id },
  previews: [],
  parts: [],
  owned: false,
  onSale: true,
  soldSince: Date.now() - days * DAY,
  ...(likes ? { likes: likes[0], recentLikes: likes[1] } : {}),
});
const scene = (id: string, likesWeek: number): IGalleryScene => ({
  official: true,
  lookId: `plus:fluideq:${id}`,
  authorId: 'fluideq',
  sceneId: id,
  authorName: 'FluidEQ',
  authorHandle: 'fluideq',
  version: 1,
  category: 'nature',
  names: { en: id },
  swatch: ['#00e5cf'],
  hasPhoto: false,
  likes: likesWeek,
  likesWeek,
  adds: 0,
  updatedAt: '2026-12-01T00:00:00Z',
  liked: false,
  added: false,
});

const getLookStore = jest.fn<Promise<TLookStoreOutcome>, []>();
const likeLook = jest.fn<Promise<ILookLikes | undefined>, [string, boolean]>();

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore,
        likeLook,
        onLookStoreChanged: jest.fn(),
        lookStorePreview: jest.fn(async () => null),
      },
    },
  });
});

const sell = async (listing: ILookListing[], plusMember = false) => {
  getLookStore.mockResolvedValue({
    ok: true,
    store: { listing, packs: [], newer: [], plusMember },
  });
  await act(() => refreshLookStore());
  // The Store opened afresh: a page before this one held its own order.
  act(() => noteStoreRailPress());
};
const show = async (place: 'featured' | 'knobs') => {
  const shelves = render(<StoreLooks place={place} />);
  await act(async () => undefined);
  return shelves;
};

afterEach(() => {
  cleanup();
  act(() => setGalleryNotice(undefined));
  jest.clearAllMocks();
  gallery.scenes = [];
});

const namesIn = (root: ParentNode, selector = '.look-card__name') =>
  [...root.querySelectorAll(selector)].map((name) => name.textContent);
const heart = (name: string) =>
  screen.getByRole('button', { name: new RegExp(`^Like ${name} `) });
/** An answer the server is still to give. */
const pending = () => {
  let answer: (likes: ILookLikes | undefined) => void = () => undefined;
  likeLook.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        answer = resolve;
      }),
  );
  return (likes: ILookLikes | undefined) => act(async () => answer(likes));
};

const KNOBS = [
  look('newest', 'knob', 1, [0, 0]),
  look('rising', 'knob', 20, [12, 12]),
  look('classic', 'knob', 200, [90, 3]),
];

describe('the heart', () => {
  it('lights at once, counts what the server says, and is taken back', async () => {
    await sell(KNOBS);
    await show('knobs');
    const answer = pending();
    fireEvent.click(heart('rising'));
    expect(heart('rising')).toHaveAttribute('aria-pressed', 'true');
    expect(heart('rising')).toHaveTextContent('13');
    expect(likeLook).toHaveBeenLastCalledWith('rising', true);
    await answer({ likes: 20, recent: 20, liked: true });
    expect(heart('rising')).toHaveTextContent('20');

    const back = pending();
    fireEvent.click(heart('rising'));
    expect(likeLook).toHaveBeenLastCalledWith('rising', false);
    await back({ likes: 19, recent: 19, liked: false });
    expect(heart('rising')).toHaveAttribute('aria-pressed', 'false');
  });

  it('pressed again before the answer, tells the server the last word alone', async () => {
    await sell(KNOBS);
    await show('knobs');
    const first = pending();
    const second = pending();
    fireEvent.click(heart('rising'));
    fireEvent.click(heart('rising'));
    expect(heart('rising')).toHaveAttribute('aria-pressed', 'false');
    expect(likeLook).toHaveBeenCalledTimes(1);
    await first({ likes: 13, recent: 13, liked: true });
    expect(likeLook.mock.calls).toEqual([
      ['rising', true],
      ['rising', false],
    ]);
    await second({ likes: 12, recent: 12, liked: false });
    expect(heart('rising')).toHaveTextContent('12');

    // Off and on again: what was already told stands, and nothing more is sent.
    likeLook.mockClear();
    const only = pending();
    fireEvent.click(heart('rising'));
    fireEvent.click(heart('rising'));
    fireEvent.click(heart('rising'));
    await only({ likes: 13, recent: 13, liked: true });
    expect(likeLook).toHaveBeenCalledTimes(1);
    expect(heart('rising')).toHaveAttribute('aria-pressed', 'true');
  });

  it('goes back as it was when the like does not take, and says so', async () => {
    await sell(KNOBS);
    await show('knobs');
    likeLook.mockResolvedValueOnce(undefined);
    fireEvent.click(heart('rising'));
    await act(async () => undefined);
    expect(heart('rising')).toHaveAttribute('aria-pressed', 'false');
    expect(heart('rising')).toHaveTextContent('12');
    expect(screen.getByText(/Your like was not saved/)).toBeInTheDocument();
  });

  it('stands alone before anybody likes a look, and is not there without likes', async () => {
    await sell(KNOBS);
    const shelves = await show('knobs');
    expect(heart('newest')).toHaveClass('look-like--none');
    expect(heart('rising')).not.toHaveClass('look-like--none');
    shelves.unmount();
    await sell([look('before', 'knob', 1)]);
    await show('knobs');
    expect(namesIn(document)).toEqual(['before']);
    expect(document.querySelector('.look-like')).toBeNull();
  });

  // Ivan, 2026-12-25: "tiene que estar igual que en las escenas ... todos en la
  // misma posición". A scene's card is the control, in the same list.
  it('stands where a scene’s does: first in the foot, with the key after it and the price over both', async () => {
    gallery.scenes = [scene('Neon', 2), scene('Reef', 9)];
    await sell(KNOBS);
    await show('featured');
    const feet = [...document.querySelectorAll('.gallery-card__foot')];
    const isLook = (foot: Element) => foot.closest('.look-card') !== null;
    expect(feet.some(isLook) && feet.some((foot) => !isLook(foot))).toBe(true);
    feet.forEach((foot) => {
      expect(foot.querySelector('button, span.gallery-like')).toHaveClass(
        'gallery-like',
      );
      expect(foot.querySelector('.look-price, .look-chip')).toBeNull();
    });
  });

  it('is on a look’s page too, the same like', async () => {
    await sell(KNOBS);
    await show('knobs');
    fireEvent.click(screen.getAllByRole('button', { name: 'See rising' })[0]);
    const page = document.querySelector<HTMLElement>('.look-page');
    const onPage = within(page as HTMLElement).getByRole('button', {
      name: /^Like rising/,
    });
    likeLook.mockResolvedValueOnce({ likes: 13, recent: 13, liked: true });
    fireEvent.click(onPage);
    await act(async () => undefined);
    expect(onPage).toHaveTextContent('13');
    expect(onPage).toHaveAttribute('aria-pressed', 'true');
  });
});

describe('a shelf', () => {
  it('opens on the most liked of the last 30 days, with the newest a press away', async () => {
    await sell(KNOBS);
    await show('knobs');
    const cards = () =>
      namesIn(document.querySelector('.look-store__grid') as ParentNode);
    expect(cards()).toEqual(['rising', 'classic', 'newest']);
    fireEvent.click(screen.getByRole('button', { name: 'Newest' }));
    expect(cards()).toEqual(['newest', 'rising', 'classic']);
  });

  it('holds its order while it is up, whatever is liked, and takes the new one next time', async () => {
    await sell(KNOBS);
    await show('knobs');
    const cards = () =>
      namesIn(document.querySelector('.look-store__grid') as ParentNode);
    likeLook.mockResolvedValueOnce({ likes: 500, recent: 500, liked: true });
    fireEvent.click(heart('newest'));
    await act(async () => undefined);
    // The listing asked again as the window comes back moves nothing either.
    getLookStore.mockResolvedValue({
      ok: true,
      store: {
        listing: [
          look('newest', 'knob', 1, [500, 500]),
          look('arrived', 'knob', 0, [0, 0]),
          ...KNOBS.slice(1),
        ],
        packs: [],
        newer: [],
        plusMember: false,
      },
    });
    await act(() => refreshLookStore());
    expect(heart('newest')).toHaveTextContent('500');
    expect(cards()).toEqual(['rising', 'classic', 'newest', 'arrived']);
    act(() => noteStoreRailPress());
    expect(cards()).toEqual(['newest', 'rising', 'classic', 'arrived']);
  });

  it('has no orders and stays newest first against a server from before likes', async () => {
    await sell([look('one', 'knob', 1), look('two', 'knob', 2)]);
    await show('knobs');
    expect(screen.queryByRole('group', { name: 'Sort' })).toBeNull();
    expect(
      namesIn(document.querySelector('.look-store__grid') as ParentNode),
    ).toEqual(['one', 'two']);
  });
});

describe('Featured', () => {
  const LISTING = [
    look('theme-new', 'theme', 1, [0, 0]),
    look('theme-loved', 'theme', 100, [50, 40]),
    look('theme-old', 'theme', 300, [400, 1]),
    look('knob-new', 'knob', 2, [0, 0]),
    look('knob-loved', 'knob', 90, [30, 20]),
    look('knob-third', 'knob', 95, [3, 3]),
  ];
  const row = (name: string) => screen.getByRole('region', { name });
  const parade = () =>
    [
      ...document.querySelectorAll('.themes-band--parade .themes-flow__card'),
    ].map((card) => card.getAttribute('aria-label'));

  it('opens a member’s on what is liked most, and what just arrived right under it', async () => {
    gallery.scenes = [scene('Neon', 2), scene('Reef', 9), scene('Prism', 1)];
    await sell(LISTING, true);
    await show('featured');
    expect(screen.getByText('What people like most')).toBeInTheDocument();
    expect(parade()).toEqual(['Reef', 'theme-loved', 'knob-loved']);
    const titles = [...document.querySelectorAll('.look-row__title')].map(
      (title) => title.textContent,
    );
    expect(titles[0]).toBe('Just arrived');
    // The newest of every kind, and none of them, nor the top's, shown twice.
    expect(namesIn(row('Just arrived'))).toEqual([
      'theme-new',
      'knob-new',
      'knob-third',
      'theme-old',
    ]);
    expect(screen.queryByRole('region', { name: 'Knobs' })).toBeNull();
    expect(namesIn(row('Scenes'), '.gallery-card__name')).toEqual([
      'Neon',
      'Prism',
    ]);
  });

  it('shows somebody without Plus the scene and the two looks liked most', async () => {
    gallery.scenes = [scene('Neon', 2), scene('Reef', 9)];
    await sell(LISTING);
    await show('featured');
    expect(namesIn(document, '.look-showcase__name')).toEqual([
      'Reef',
      'theme-loved',
      'knob-loved',
    ]);
  });

  it('is all the newest before anybody likes a look', async () => {
    gallery.scenes = [scene('Neon', 2), scene('Reef', 9)];
    await sell(
      LISTING.map((one) => ({ ...one, likes: 0, recentLikes: 0 })),
      true,
    );
    await show('featured');
    expect(parade()).toEqual(['Neon', 'theme-new', 'knob-new']);
    expect(screen.queryByRole('region', { name: 'Just arrived' })).toBeNull();
    expect(screen.queryByText('What people like most')).toBeNull();
  });
});
