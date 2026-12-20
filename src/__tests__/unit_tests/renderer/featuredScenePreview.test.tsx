/**
 * @jest-environment jsdom
 *
 * A scene tile at the top of Featured plays its moving preview while the
 * pointer or the keyboard is on it, as a scene card does in the Scenes shelf
 * (Ivan, 2026-12-15: "in featured if there is a scene there it needs to
 * preview like when we hover on scenes"): the same clip and the same one
 * turn to play (`cardClip.ts`, `onePlaying.ts`), its picture held under it.
 */

import '@testing-library/jest-dom';
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import type { IGalleryScene } from 'common/plusGallery';
import type { ILookListing } from 'common/lookStore';
import FeaturedShowcase from 'renderer/store/FeaturedShowcase';

jest.mock('renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join('|')}` : key,
  }),
}));
jest.mock('renderer/account/accountStore', () => ({
  useAccount: () => ({ identity: { id: 'me' } }),
}));
// The clip a scene card plays, asked only while its tile has the turn.
jest.mock('renderer/plus/cardClip', () => ({
  useKnownWithoutClip: () => false,
  useSceneClip: (_scene: unknown, _me: unknown, playing: boolean) =>
    playing ? 'clip.webm' : undefined,
}));
jest.mock('renderer/plus/SceneClip', () => ({
  __esModule: true,
  default: ({ url }: { url: string }) => <span data-clip={url} />,
}));
jest.mock('renderer/plus/GalleryParts', () => ({
  ScenePicture: () => <span data-scene-picture />,
}));
jest.mock('renderer/plus/sceneStore', () => ({
  useKeepsLook: () => false,
}));
jest.mock('renderer/store/useLookPreview', () => ({
  useLookPreview: () => undefined,
}));
jest.mock('renderer/store/lookStoreState', () => ({
  ...jest.requireActual<object>('renderer/store/lookStoreState'),
  useLookStore: () => ({
    plusMember: false,
    packs: [],
    newer: [],
    listing: [],
  }),
}));

const scene = {
  lookId: 'dance-floor',
  version: 1,
  names: { en: 'Fluid’s Dance Floor' },
  name: 'Fluid’s Dance Floor',
  adds: 0,
  authorId: 'fluid',
  publishedAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
} as unknown as IGalleryScene;

const wave: ILookListing = {
  id: 'wave-aurora',
  kind: 'wave',
  version: 1,
  price: 1,
  names: { en: 'Aurora wave' },
  previews: [],
  parts: ['wave'],
  owned: false,
  onSale: true,
};

afterEach(cleanup);

const clips = () => document.querySelectorAll('[data-clip]').length;

describe("a scene tile's preview in Featured", () => {
  const draw = () =>
    render(
      <FeaturedShowcase
        pieces={[
          { kind: 'scene', scene },
          { kind: 'look', look: wave },
        ]}
        onOpenLook={jest.fn()}
        onOpenScene={jest.fn()}
      />,
    );

  it('plays while the pointer is on the tile, over its picture, and stops when it leaves', () => {
    draw();
    const tile = screen.getAllByRole('article')[0];
    expect(clips()).toBe(0);
    fireEvent.pointerEnter(tile);
    expect(clips()).toBe(1);
    expect(tile.querySelector('[data-scene-picture]')).toBeInTheDocument();
    fireEvent.pointerLeave(tile);
    expect(clips()).toBe(0);
  });

  it('plays while the keyboard is on it', () => {
    draw();
    const tile = screen.getAllByRole('article')[0];
    act(() => tile.querySelector<HTMLElement>('button')?.focus());
    expect(clips()).toBe(1);
  });

  it("a look's tile plays nothing (the positive control is above)", () => {
    draw();
    const look = screen.getAllByRole('article')[1];
    fireEvent.pointerEnter(look);
    expect(clips()).toBe(0);
  });
});
