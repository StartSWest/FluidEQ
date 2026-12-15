/**
 * @jest-environment jsdom
 *
 * The Store's front and a look's page. Featured (Ivan, 2026-12-14: "this is
 * not what you promised for the destacado"): a showcase of one newest piece
 * of each kind, a scene among them, turned only by a hand, and a row of the
 * newest four of each kind under it. A look's page (2026-12-13) has more of
 * its kind under it ("I want something nicer") and gives way to the rail
 * ("when switching to another menu item it needs to go there").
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
import type { IGalleryScene } from 'common/plusGallery';
import { openGalleryPage, openPlusPlace } from 'renderer/plus/plusNavigation';
import { showcaseStep } from 'renderer/store/FeaturedShowcase';
import StoreLooks from 'renderer/store/StoreLooks';
import {
  noteStoreRailPress,
  refreshLookStore,
} from 'renderer/store/lookStoreState';

// The gallery's newest scenes, as Featured asks for them: what the list
// holds is set by each case; `loaded` false is the gallery not answered yet.
const gallery: { scenes: IGalleryScene[]; loaded: boolean } = {
  scenes: [],
  loaded: true,
};
jest.mock('renderer/plus/galleryStore', () => ({
  ...jest.requireActual<object>('renderer/plus/galleryStore'),
  useGalleryList: () => ({
    list: { ...gallery, more: false, loading: !gallery.loaded },
    loadMore: jest.fn(),
    reload: jest.fn(),
  }),
  refreshGalleryOnShow: jest.fn(),
}));
jest.mock('renderer/plus/plusNavigation', () => ({
  ...jest.requireActual<object>('renderer/plus/plusNavigation'),
  openGalleryPage: jest.fn(),
  openPlusPlace: jest.fn(),
}));

const scene = (id: string, name: string, at: number): IGalleryScene => ({
  official: true,
  lookId: `plus:fluideq:${id}`,
  authorId: 'fluideq',
  sceneId: id,
  authorName: 'FluidEQ',
  authorHandle: 'fluideq',
  version: 1,
  category: 'nature',
  names: { en: name },
  swatch: ['#00e5cf'],
  hasPhoto: false,
  likes: 0,
  likesWeek: 0,
  adds: 0,
  updatedAt: new Date(Date.UTC(2026, 11, 10 - at)).toISOString(),
  liked: false,
  added: false,
});

const SCENES = ['Neon', 'Reef', 'Nebula', 'Prism', 'Lantern'].map((name, at) =>
  scene(name.toLowerCase(), name, at),
);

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
  look('handle-e', 'Wood handle', 'slider'),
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

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
  gallery.scenes = [];
  gallery.loaded = true;
});

/** Rendered, and the question the shelves ask on opening answered. */
const show = async (place: 'featured' | 'sliders' | 'knobs') => {
  const shelves = render(<StoreLooks place={place} />);
  await act(async () => undefined);
  return shelves;
};

const said = () => document.querySelector('.look-showcase__said')?.textContent;
const reachable = () =>
  [...document.querySelectorAll<HTMLElement>('.look-showcase__slide')]
    // jsdom has no `inert` property; the attribute is what React writes.
    .filter((slide) => !slide.hasAttribute('inert'))
    .map((slide) => slide.querySelector('.look-showcase__name')?.textContent);
// A dot of the showcase: named for its piece, as the piece's card in its row is.
const dot = (name: string) =>
  document.querySelector(
    `.look-showcase__dot[aria-label="${name}"]`,
  ) as HTMLElement;
const rowNames = (title: string) =>
  [
    ...(screen
      .getByRole('region', { name: title })
      .querySelectorAll('.look-card__name, .gallery-card__name') ?? []),
  ].map((name) => name.textContent);

describe('where the showcase turns to', () => {
  it('steps one either way and goes round from both ends', () => {
    expect(showcaseStep(0, 1, 3)).toBe(1);
    expect(showcaseStep(2, 1, 3)).toBe(0);
    expect(showcaseStep(0, -1, 3)).toBe(2);
    expect(showcaseStep(1, -1, 3)).toBe(0);
    // One piece: every step stays on it.
    expect(showcaseStep(0, 1, 1)).toBe(0);
    expect(showcaseStep(0, -1, 1)).toBe(0);
  });
});

describe("the Store's front", () => {
  it('shows the newest scene, then the newest look of each kind, one at a time', async () => {
    gallery.scenes = SCENES;
    await sell(LISTING);
    await show('featured');
    expect(
      [...document.querySelectorAll('.look-showcase__name')].map(
        (name) => name.textContent,
      ),
    ).toEqual(['Neon', 'Alu knob', 'Alu handle']);
    // Only the slide in view can be reached; the others wait off the stage.
    expect(reachable()).toEqual(['Neon']);
    expect(said()).toBe('1 of 3: Neon');
  });

  it('turns only under a hand: the arrows, a dot, the keyboard', async () => {
    gallery.scenes = SCENES;
    await sell(LISTING);
    await show('featured');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(said()).toBe('2 of 3: Alu knob');
    expect(reachable()).toEqual(['Alu knob']);
    expect(dot('Alu knob')).toHaveAttribute('aria-pressed', 'true');

    // Back past the first goes round to the last.
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(said()).toBe('3 of 3: Alu handle');

    fireEvent.click(dot('Neon'));
    expect(said()).toBe('1 of 3: Neon');
    fireEvent.keyDown(dot('Neon'), {
      key: 'ArrowLeft',
    });
    expect(said()).toBe('3 of 3: Alu handle');
    fireEvent.keyDown(dot('Neon'), {
      key: 'ArrowRight',
    });
    expect(said()).toBe('1 of 3: Neon');
  });

  it("opens a look's page, and a scene's page in the gallery", async () => {
    gallery.scenes = SCENES;
    await sell(LISTING);
    await show('featured');
    fireEvent.click(screen.getByRole('button', { name: 'See Neon' }));
    expect(openGalleryPage).toHaveBeenCalledWith({
      kind: 'scene',
      scene: SCENES[0],
      from: { sort: 'new' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    // The look's own button in the showcase, not its card in the row.
    const showcase = document.querySelector('.look-showcase') as HTMLElement;
    fireEvent.click(
      [...showcase.querySelectorAll('button')].find(
        (button) => button.textContent === 'See Alu knob',
      ) as HTMLElement,
    );
    expect(document.querySelector('.look-page__name')).toHaveTextContent(
      'Alu knob',
    );
  });

  it('has a row of the newest four of each kind, scenes first, each with the way to all', async () => {
    gallery.scenes = SCENES;
    await sell(LISTING);
    await show('featured');
    expect(
      [...document.querySelectorAll('.look-row__title')].map(
        (title) => title.textContent,
      ),
    ).toEqual(['Scenes', 'Knobs', 'Sliders']);
    expect(rowNames('Scenes')).toEqual(['Neon', 'Reef', 'Nebula', 'Prism']);
    expect(rowNames('Sliders')).toEqual([
      'Alu handle',
      'Console handle',
      'Glass handle',
      'Hifi handle',
    ]);
    // How many the kind has, not how many the row shows.
    expect(
      screen
        .getByRole('region', { name: 'Sliders' })
        .querySelector('.look-row__count'),
    ).toHaveTextContent('5');

    const all = (title: string) =>
      [
        ...screen
          .getByRole('region', { name: title })
          .querySelectorAll('button'),
      ].find((button) => button.textContent === 'See all') as HTMLElement;
    fireEvent.click(all('Sliders'));
    expect(openPlusPlace).toHaveBeenLastCalledWith('sliders');
    fireEvent.click(all('Scenes'));
    expect(openPlusPlace).toHaveBeenLastCalledWith('visualizers');
  });

  it('holds the showcase and the scenes row at their size until the gallery answers', async () => {
    gallery.loaded = false;
    await sell(LISTING);
    const shelves = await show('featured');
    expect(document.querySelector('.look-showcase--waiting')).not.toBeNull();
    expect(document.querySelector('.look-showcase__slide')).toBeNull();
    expect(
      screen
        .getByRole('region', { name: 'Scenes' })
        .querySelectorAll('.gallery-card--skeleton'),
    ).toHaveLength(4);

    gallery.loaded = true;
    gallery.scenes = SCENES.slice(0, 1);
    shelves.rerender(<StoreLooks place="featured" />);
    expect(document.querySelector('.look-showcase--waiting')).toBeNull();
    expect(said()).toBe('1 of 3: Neon');
  });

  it('leaves the scenes out when the gallery has none, and stands on its looks', async () => {
    await sell(LISTING.slice(0, 1));
    await show('featured');
    expect(screen.queryByRole('region', { name: 'Scenes' })).toBeNull();
    expect(said()).toBe('1 of 1: Alu handle');
    // One piece: nothing to turn.
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull();
    expect(document.querySelector('.look-showcase__dots')).toBeNull();
  });

  it('is never drawn on another shelf', async () => {
    gallery.scenes = SCENES;
    await sell(LISTING);
    await show('sliders');
    expect(document.querySelector('.look-showcase')).toBeNull();
    expect(document.querySelector('.look-row')).toBeNull();
    expect(document.querySelectorAll('.look-card')).toHaveLength(5);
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
    expect(more).toEqual([
      'Console handle',
      'Glass handle',
      'Hifi handle',
      'Wood handle',
    ]);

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
      document.querySelectorAll('.look-sides__tile')[0] ?? document.body,
    );
    expect(document.querySelector('.look-page')).not.toBeNull();
  });
});
