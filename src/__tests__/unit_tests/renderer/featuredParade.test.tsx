/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A member's Featured opens on a parade of what is new (Ivan, 2026-12-16:
 * "la session de destacada debe ser mejor esta muy basical"; his pick, "B
 * desfile"): the newest scene and the newest look of each kind in one cover
 * flow on the themes band's card, each card saying what it is, the
 * front one opening its page. Somebody without Plus keeps the themes in Plus
 * and the three tiles: the control. Until the gallery answers the stage
 * stands empty, and no row changes when it does.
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
import StoreLooks from 'renderer/store/StoreLooks';
import { refreshLookStore } from 'renderer/store/lookStoreState';
import { setLightWindow } from 'renderer/utils/windowSide';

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
const lookStorePreview = jest.fn(async (_pack: string, _sha12: string) => null);

beforeAll(() => {
  Element.prototype.scrollTo = jest.fn();
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: {
      ipcRenderer: {
        getLookStore,
        onLookStoreChanged: jest.fn(),
        lookStorePreview,
      },
    },
  });
});

const sell = async (listing: ILookListing[], plusMember: boolean) => {
  getLookStore.mockResolvedValue({
    ok: true,
    store: { listing, packs: [], newer: [], plusMember },
  });
  await act(() => refreshLookStore());
};

afterEach(() => {
  cleanup();
  jest.clearAllMocks();
  gallery.scenes = [];
  gallery.loaded = true;
});

const show = async () => {
  const shelves = render(<StoreLooks place="featured" />);
  await act(async () => undefined);
  return shelves;
};

const parade = () => document.querySelector('.themes-band--parade');
/** The parade's cards, as their plates say them: kind, then name. */
const cards = () =>
  [...document.querySelectorAll('.themes-band--parade .themes-flow__card')].map(
    (card) => card.querySelector('.themes-flow__name')?.textContent,
  );
const rowNames = (title: string) =>
  [
    ...(screen
      .getByRole('region', { name: title })
      .querySelectorAll('.look-card__name, .gallery-card__name') ?? []),
  ].map((name) => name.textContent);

describe("a member's Featured", () => {
  it('opens on the parade: the newest scene, then the newest look of each kind, each saying what it is', async () => {
    gallery.scenes = SCENES;
    await sell(LISTING, true);
    await show();
    expect(parade()).not.toBeNull();
    expect(document.querySelector('.look-showcase')).toBeNull();
    expect(cards()).toEqual(['SceneNeon', 'KnobAlu knob', 'SliderAlu handle']);
  });

  it('opens the scene in the gallery, and a look on its page, from the front card', async () => {
    gallery.scenes = SCENES;
    await sell(LISTING, true);
    await show();
    const front = () =>
      document.querySelector(
        '.themes-band--parade .themes-flow__card.is-front',
      ) as HTMLElement;
    fireEvent.click(front());
    expect(openGalleryPage).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'scene', scene: SCENES[0] }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(front());
    expect(
      screen.getByRole('heading', { name: 'Alu knob' }),
    ).toBeInTheDocument();
  });

  it('leads to the scenes and the window themes', async () => {
    await sell(LISTING, true);
    await show();
    const band = within(parade() as HTMLElement);
    fireEvent.click(band.getByRole('button', { name: 'See scenes' }));
    fireEvent.click(band.getByRole('button', { name: 'See window themes' }));
    expect(openPlusPlace).toHaveBeenNthCalledWith(1, 'visualizers');
    expect(openPlusPlace).toHaveBeenNthCalledWith(2, 'theme');
  });

  it('stands empty at its size until the gallery answers, and no row changes when it does', async () => {
    gallery.scenes = SCENES;
    gallery.loaded = false;
    await sell(LISTING, true);
    const view = await show();
    expect(parade()?.querySelector('.themes-flow__stage')).not.toBeNull();
    expect(cards()).toEqual([]);
    const before = rowNames('Sliders');
    gallery.loaded = true;
    view.rerender(<StoreLooks place="featured" />);
    await act(async () => undefined);
    expect(cards()).toHaveLength(3);
    expect(rowNames('Sliders')).toEqual(before);
    // What the parade shows is not shown again in its row.
    expect(before).not.toContain('Alu handle');
    expect(before).toContain('Console handle');
  });
});

describe("the parade's pictures", () => {
  // The parade stands on the window's own card (Ivan, 2026-12-17: "so remove
  // that dark bg"), so a look shows the picture taken on a window of the same
  // Brightness. Alu knob stands in the parade alone, in no row, so every
  // picture asked of it is the parade's.
  const sided = LISTING.map((one) => ({
    ...one,
    previews: [
      {
        sha12: `${one.id}-dark`.padEnd(12, '0').slice(0, 12),
        width: 640,
        height: 400,
        side: 'dark' as const,
      },
      {
        sha12: `${one.id}-lght`.padEnd(12, '0').slice(0, 12),
        width: 640,
        height: 400,
        side: 'light' as const,
      },
    ],
  }));
  const asked = () =>
    lookStorePreview.mock.calls
      .filter(([pack]) => pack === 'knob-a')
      .map(([, sha12]) => sha12);

  afterEach(() => {
    act(() => setLightWindow(false));
  });

  it('shows the light picture on a light window', async () => {
    act(() => setLightWindow(true));
    await sell(sided, true);
    await show();
    expect(asked()).toEqual(['knob-a-lght0']);
  });

  it('and the dark one on a dark window (the control)', async () => {
    await sell(sided, true);
    await show();
    expect(asked()).toEqual(['knob-a-dark0']);
  });
});

describe('the rows under the parade', () => {
  // More kinds than the three tiles hold, so only the parade's own rule
  // keeps its looks out of their rows.
  const WIDE = [
    ...LISTING,
    look('graph-a', 'Alu graph', 'graph'),
    look('graph-b', 'Night graph', 'graph'),
    look('meter-a', 'Alu meter', 'meter'),
    look('meter-b', 'Night meter', 'meter'),
  ];
  const shownIn = (title: string) => {
    const row = screen.queryByRole('region', { name: title });
    return [...(row?.querySelectorAll('.look-card__name') ?? [])].map(
      (name) => name.textContent,
    );
  };

  it('never show again what the parade shows', async () => {
    gallery.scenes = SCENES;
    await sell(WIDE, true);
    await show();
    expect(cards()).toEqual(
      expect.arrayContaining(['Graph styleAlu graph', 'MeterAlu meter']),
    );
    expect(shownIn('Graph styles')).toEqual(['Night graph']);
    expect(shownIn('Meters')).toEqual(['Night meter']);
  });
});

describe('Featured without Plus (the control)', () => {
  it('keeps its three tiles, and no parade', async () => {
    gallery.scenes = SCENES;
    await sell(LISTING, false);
    await show();
    expect(parade()).toBeNull();
    expect(document.querySelector('.look-showcase')).not.toBeNull();
  });
});
