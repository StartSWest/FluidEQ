/**
 * @jest-environment jsdom
 *
 * The Store's front and a look's page (Ivan, 2026-12-13): the newest three
 * looks as a deck ("3 card deck feature"), a page with more of its kind
 * under it ("I want something nicer"), and a page that gives way to the
 * rail ("when switching to another menu item it needs to go there").
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { ILookListing, TLookStoreOutcome } from 'common/lookStore';
import { deckPlace } from 'renderer/store/FeaturedDeck';
import StoreLooks from 'renderer/store/StoreLooks';
import {
  noteStoreRailPress,
  refreshLookStore,
} from 'renderer/store/lookStoreState';

const look = (
  id: string,
  name: string,
  kind: ILookListing['kind'],
): ILookListing => ({
  id,
  kind,
  version: 1,
  price: 3,
  names: { en: name },
  previews: [],
  parts: [kind === 'knob' ? 'knob' : 'slider'],
  owned: false,
  onSale: true,
});

const LISTING = [
  look('handle-a', 'Alu handle', 'slider'),
  look('handle-b', 'Console handle', 'slider'),
  look('handle-c', 'Glass handle', 'slider'),
  look('handle-d', 'Hifi handle', 'slider'),
  look('knob-a', 'Alu knob', 'knob'),
];

const getLookStore = jest.fn<Promise<TLookStoreOutcome>, []>();

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore,
        onLookStoreChanged: jest.fn(),
        lookStorePreview: jest.fn(async () => null),
      },
    },
  });
});

const sell = async (listing: ILookListing[]) => {
  getLookStore.mockResolvedValue({
    ok: true,
    store: { listing, packs: [], newer: [], plusMember: false },
  });
  await act(() => refreshLookStore());
};

afterEach(cleanup);

/** Rendered, and the question the shelves ask on opening answered. */
const show = async (place: 'featured' | 'sliders' | 'knobs') => {
  const shelves = render(<StoreLooks place={place} />);
  await act(async () => undefined);
  return shelves;
};

const cards = () =>
  [...document.querySelectorAll<HTMLElement>('.look-deck__card')].map(
    (card) => `${card.dataset.place}:${card.getAttribute('aria-label')}`,
  );
const frontName = () => document.querySelector('.look-deck__name')?.textContent;

describe('where a card of the deck lies', () => {
  it('puts the next one to the right and the one after to the left', () => {
    expect([0, 1, 2].map((at) => deckPlace(at, 0, 3))).toEqual([
      'front',
      'right',
      'left',
    ]);
    expect([0, 1, 2].map((at) => deckPlace(at, 2, 3))).toEqual([
      'right',
      'left',
      'front',
    ]);
    // Two cards: the other one is to the right, whichever is in front.
    expect([0, 1].map((at) => deckPlace(at, 1, 2))).toEqual(['right', 'front']);
  });
});

describe("the Store's front", () => {
  it('shows the newest three as a deck and the rest on the shelf', async () => {
    await sell(LISTING);
    await show('featured');
    expect(cards()).toEqual([
      'front:See Alu handle',
      'right:Console handle',
      'left:Glass handle',
    ]);
    expect(frontName()).toBe('Alu handle');
    // The other two stand on the shelf, as cards.
    expect(
      [...document.querySelectorAll('.look-store__grid .look-card__name')].map(
        (name) => name.textContent,
      ),
    ).toEqual(['Hifi handle', 'Alu knob']);
  });

  it('brings a card behind to the front when pressed, and opens the one in front', async () => {
    await sell(LISTING);
    await show('featured');
    fireEvent.click(
      document.querySelector(
        '.look-deck__card[aria-label="Glass handle"]',
      ) as HTMLElement,
    );
    expect(frontName()).toBe('Glass handle');
    expect(cards()).toEqual([
      'right:Alu handle',
      'left:Console handle',
      'front:See Glass handle',
    ]);
    // Still the shelf: a card coming forward opens nothing.
    expect(document.querySelector('.look-page')).toBeNull();

    fireEvent.click(
      document.querySelector(
        '.look-deck__card[data-place="front"]',
      ) as HTMLElement,
    );
    expect(document.querySelector('.look-page__name')).toHaveTextContent(
      'Glass handle',
    );
  });

  it('is one card with no deck behind it while one look is sold, and none on another shelf', async () => {
    await sell(LISTING.slice(0, 1));
    const shelves = await show('featured');
    expect(cards()).toEqual(['front:See Alu handle']);
    expect(document.querySelector('.look-deck__dots')).toBeNull();
    expect(document.querySelector('.look-store__grid')).toBeNull();

    await sell(LISTING);
    shelves.rerender(<StoreLooks place="sliders" />);
    expect(document.querySelector('.look-deck')).toBeNull();
    expect(document.querySelectorAll('.look-card')).toHaveLength(4);
  });
});

describe("a look's page", () => {
  const openFirstSlider = () => {
    fireEvent.click(
      screen.getAllByRole('button', { name: 'See Alu handle' })[0],
    );
  };

  it('shows more of its kind under it, and opens one from there', async () => {
    await sell(LISTING);
    await show('sliders');
    openFirstSlider();
    expect(document.querySelector('.look-page__name')).toHaveTextContent(
      'Alu handle',
    );
    const more = [
      ...document.querySelectorAll('.look-more .look-card__name'),
    ].map((name) => name.textContent);
    // The other sliders, never itself and never a knob.
    expect(more).toEqual(['Console handle', 'Glass handle', 'Hifi handle']);

    fireEvent.click(
      document.querySelector('.look-more .look-card__name') as HTMLElement,
    );
    expect(document.querySelector('.look-page__name')).toHaveTextContent(
      'Console handle',
    );
  });

  it('gives way to the rail: another place, or the same one pressed again', async () => {
    await sell(LISTING);
    const shelves = await show('sliders');
    openFirstSlider();
    expect(document.querySelector('.look-page')).not.toBeNull();

    // Knobs chosen on the rail from a slider's page.
    act(() => noteStoreRailPress());
    shelves.rerender(<StoreLooks place="knobs" />);
    expect(document.querySelector('.look-page')).toBeNull();
    expect(
      [...document.querySelectorAll('.look-card__name')].map(
        (name) => name.textContent,
      ),
    ).toEqual(['Alu knob']);

    // Open a knob, then press Knobs itself: back to the shelf.
    fireEvent.click(screen.getAllByRole('button', { name: 'See Alu knob' })[0]);
    expect(document.querySelector('.look-page')).not.toBeNull();
    act(() => noteStoreRailPress());
    expect(document.querySelector('.look-page')).toBeNull();
  });

  // The control: a change of place alone, with no press on the rail, is not
  // what closes a page (a look's notice changes the place and opens a page).
  it('stays open when nothing was pressed on the rail', async () => {
    await sell(LISTING);
    await show('sliders');
    openFirstSlider();
    fireEvent.click(
      document.querySelectorAll('.look-page__thumb')[0] ?? document.body,
    );
    expect(document.querySelector('.look-page')).not.toBeNull();
  });
});
