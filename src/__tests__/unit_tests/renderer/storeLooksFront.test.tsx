/**
 * @jest-environment jsdom
 *
 * The Store's front and a look's page. Featured (Ivan, 2026-12-14: "this is
 * not what you promised for the destacado"): three pieces side by side on
 * top, the newest scene and the newest looks ("perhaps we can put 3 things in
 * the header"), and a row of the newest four of each kind under them. A look's page (2026-12-13) has more of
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
  within,
} from '@testing-library/react';
import type { ILookListing, TLookStoreOutcome } from 'common/lookStore';
import type { IGalleryScene } from 'common/plusGallery';
import { openGalleryPage, openPlusPlace } from 'renderer/plus/plusNavigation';
import { showcasePieces } from 'renderer/store/FeaturedShowcase';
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

/** The names over the showcase's tiles, in order. */
const tiles = () =>
  [...document.querySelectorAll('.look-showcase__name')].map(
    (name) => name.textContent,
  );
const rowNames = (title: string) =>
  [
    ...(screen
      .getByRole('region', { name: title })
      .querySelectorAll('.look-card__name, .gallery-card__name') ?? []),
  ].map((name) => name.textContent);

describe('what the showcase shows', () => {
  const at = (day: number) => Date.UTC(2026, 11, day);
  const sold = (id: string, kind: ILookListing['kind'], day?: number) => ({
    ...look(id, id, kind),
    soldSince: day === undefined ? undefined : at(day),
  });

  it('the newest scene, then the two looks put on sale last', () => {
    const pieces = showcasePieces(SCENES[0], [
      sold('knob', 'knob', 2),
      sold('slider', 'slider', 9),
      sold('theme', 'theme', 5),
      sold('graph', 'graph', 1),
    ]);
    expect(
      pieces.map((piece) =>
        piece.kind === 'look' ? piece.look.id : piece.scene.sceneId,
      ),
    ).toEqual(['neon', 'slider', 'theme']);
  });

  it('keeps the shelves order for looks put on sale together, an undated one last', () => {
    const pieces = showcasePieces(undefined, [
      sold('graph', 'graph'),
      sold('knob', 'knob', 4),
      sold('slider', 'slider', 4),
      sold('theme', 'theme', 4),
    ]);
    // No scene: a third look takes its place.
    expect(
      pieces.map((piece) => (piece.kind === 'look' ? piece.look.id : '')),
    ).toEqual(['knob', 'slider', 'theme']);
  });

  it('shows what there is when there are fewer than three', () => {
    expect(showcasePieces(undefined, [sold('knob', 'knob', 1)])).toHaveLength(
      1,
    );
    expect(showcasePieces(undefined, [])).toEqual([]);
  });
});

describe("the Store's front", () => {
  it('shows the newest scene and the newest looks side by side, each a way in', async () => {
    gallery.scenes = SCENES;
    await sell(LISTING);
    await show('featured');
    expect(tiles()).toEqual(['Neon', 'Alu knob', 'Alu handle']);
    const showcase = screen.getByRole('region', { name: 'Featured' });
    // Each tile says what it is: its kind over its name.
    expect(
      [...showcase.querySelectorAll('.look-showcase__eyebrow')].map(
        (kind) => kind.textContent,
      ),
    ).toEqual(['Scene', 'Knob', 'Slider']);
    // Nothing to turn: no arrows, no dots.
    expect(within(showcase).queryByRole('button', { name: 'Next' })).toBeNull();
    expect(within(showcase).getAllByRole('button')).toHaveLength(3);
  });

  it("opens a look's page, and a scene's page in the gallery", async () => {
    gallery.scenes = SCENES;
    await sell(LISTING);
    await show('featured');
    const showcase = screen.getByRole('region', { name: 'Featured' });
    fireEvent.click(within(showcase).getByRole('button', { name: 'See Neon' }));
    expect(openGalleryPage).toHaveBeenCalledWith({
      kind: 'scene',
      scene: SCENES[0],
      from: { sort: 'new' },
    });

    fireEvent.click(
      within(showcase).getByRole('button', { name: 'See Alu knob' }),
    );
    expect(document.querySelector('.look-page__name')).toHaveTextContent(
      'Alu knob',
    );
  });

  it('has a row of the newest four of each kind after the header, scenes first, each with the way to all', async () => {
    gallery.scenes = SCENES;
    await sell(LISTING);
    await show('featured');
    expect(
      [...document.querySelectorAll('.look-row__title')].map(
        (title) => title.textContent,
      ),
    ).toEqual(['Scenes', 'Sliders']);
    // What the header shows is not shown again under it: its scene and its
    // looks leave their rows, and a row left with none (the one knob) goes.
    expect(rowNames('Scenes')).toEqual(['Reef', 'Nebula', 'Prism', 'Lantern']);
    expect(rowNames('Sliders')).toEqual([
      'Console handle',
      'Glass handle',
      'Hifi handle',
      'Wood handle',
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

  it('holds three tiles and the scenes row at their size until the gallery answers', async () => {
    gallery.loaded = false;
    await sell(LISTING);
    const shelves = await show('featured');
    const waiting = document.querySelector('.look-showcase--waiting');
    expect(waiting?.querySelectorAll('.look-showcase__tile')).toHaveLength(3);
    expect(tiles()).toEqual([]);
    expect(
      screen
        .getByRole('region', { name: 'Scenes' })
        .querySelectorAll('.gallery-card--skeleton'),
    ).toHaveLength(4);

    gallery.loaded = true;
    gallery.scenes = SCENES.slice(0, 1);
    shelves.rerender(<StoreLooks place="featured" />);
    expect(document.querySelector('.look-showcase--waiting')).toBeNull();
    expect(tiles()).toEqual(['Neon', 'Alu knob', 'Alu handle']);
  });

  it('leaves the scenes out when the gallery has none, and stands on its looks', async () => {
    await sell(LISTING.slice(0, 1));
    await show('featured');
    expect(screen.queryByRole('region', { name: 'Scenes' })).toBeNull();
    expect(tiles()).toEqual(['Alu handle']);
  });

  // The top waves and meters (2026-12-14) are kinds like the rest: each has
  // its row, and the newest of them are what the header shows.
  it('gives the top waves and the meters their rows, and its header their newest', async () => {
    gallery.scenes = SCENES;
    const today = Date.now() - 60_000;
    await sell([
      ...LISTING,
      { ...look('wave-a', 'Aurora wave', 'wave'), soldSince: today },
      { ...look('meter-a', 'LED meter', 'meter'), soldSince: today },
    ]);
    await show('featured');
    expect(tiles()).toEqual(['Neon', 'Aurora wave', 'LED meter']);
    expect(
      [...document.querySelectorAll('.look-row__title')].map(
        (title) => title.textContent,
      ),
    ).toEqual(['Scenes', 'Knobs', 'Sliders']);
    // Both in the header, so their rows, left with none, are not drawn.
    expect(screen.queryByRole('region', { name: 'Top waves' })).toBeNull();

    cleanup();
    await sell([
      ...LISTING,
      { ...look('wave-a', 'Aurora wave', 'wave'), soldSince: today },
      { ...look('wave-b', 'Ink wave', 'wave'), soldSince: today - 1000 },
      { ...look('meter-a', 'LED meter', 'meter'), soldSince: today },
    ]);
    await show('featured');
    expect(rowNames('Top waves')).toEqual(['Ink wave']);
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
