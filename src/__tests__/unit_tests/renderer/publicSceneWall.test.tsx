/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The Scenes page before signing in shows what the Store holds, each picture
 * naming its kind (Ivan, 2026-12-14, option A), its scene places filled with
 * the gallery's own public posters, playing the clip of the one tile the
 * pointer or the keyboard is on (2026-12-01: "public scene pictures and clips
 * for people not signed in"; `onePlaying.ts`). What is held: the scenes come
 * from the public catalog and never from the signed-in gallery's channels,
 * the stills fill in where the catalog has fewer, and with none the scene
 * places are the stills; the looks are painted from the first frame and the
 * scene places stand while the list is asked; a clip is asked for only on a
 * hover or a focus, of a scene that has one, and a press is the way in.
 */

import '@testing-library/jest-dom';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import type { IPublicScene } from '../../../common/publicScenes';
import PublicSceneWall, {
  type IWallLook,
  type IWallStill,
  type TWallPlace,
} from '../../../renderer/plus/PublicSceneWall';

jest.mock('../../../renderer/utils/I18nContext', () => ({
  useTranslation: () => ({
    locale: 'en',
    t: (key: string, vars?: Record<string, string | number>) =>
      vars ? `${key}:${Object.values(vars).join(',')}` : key,
  }),
}));

const AUTHOR = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';
const scene = (id: string, hasClip = true): IPublicScene => ({
  authorId: AUTHOR,
  sceneId: id,
  version: 2,
  names: { en: `Scene ${id}` },
  hasClip,
});
const STILLS: IWallStill[] = [
  'neon-horizon',
  'nebula-heart',
  'lantern-lake',
  'hyperdrive',
  'reef-light',
  'prism-bloom',
].map((id) => ({ id, name: `Still ${id}`, picture: `${id}.jpg` }));
const THEME: IWallLook = {
  id: 'jade-temple',
  kind: 'theme',
  name: 'Jade temple',
  picture: 'jade-temple.jpg',
};
const KNOB: IWallLook = {
  id: 'knob-chrono',
  kind: 'knob',
  name: 'Chronograph',
  picture: 'knob-chrono.jpg',
};

const bridge = {
  publicScenes: jest.fn(),
  publicScenePoster: jest.fn(),
  publicSceneClip: jest.fn(),
  // The signed-in gallery's channels: never asked from this page.
  galleryPicture: jest.fn(),
  galleryClip: jest.fn(),
  listGallery: jest.fn(),
};

beforeEach(() => {
  jest.clearAllMocks();
  bridge.publicScenePoster.mockImplementation(
    async (_author: string, id: string) => `data:image/webp;base64,${id}`,
  );
  bridge.publicSceneClip.mockResolvedValue({
    bytes: new Uint8Array([0x1a, 0x45, 0xdf, 0xa3]),
    mimeType: 'video/webm',
  });
  Object.defineProperty(window, 'electron', {
    configurable: true,
    value: { ipcRenderer: bridge },
  });
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    value: jest.fn(() => 'blob:clip'),
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    value: jest.fn(),
  });
  (['pause', 'load'] as const).forEach((method) =>
    Object.defineProperty(HTMLMediaElement.prototype, method, {
      configurable: true,
      value: jest.fn(),
    }),
  );
});

const renderWall = (places: readonly TWallPlace[], onOpen = jest.fn()) => {
  const view = render(
    <PublicSceneWall
      places={places}
      stills={STILLS}
      onOpen={onOpen}
      shownRef={{ current: null }}
      shown
    />,
  );
  return { ...view, onOpen };
};

const tiles = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.signed-out__scene'));
const captions = (container: HTMLElement) =>
  tiles(container).map((tile) => [
    tile.querySelector('.signed-out__kind')?.textContent,
    tile.querySelector('.signed-out__name')?.textContent,
  ]);

it('fills the scene places from the public catalog, the stills after, none twice', async () => {
  bridge.publicScenes.mockResolvedValue([
    scene('aurora'),
    scene('neon-horizon'),
  ]);
  const { container } = renderWall(['scene', THEME, 'scene', 'scene']);
  await waitFor(() =>
    expect(
      container.querySelectorAll('img[src^="data:image/webp"]'),
    ).toHaveLength(2),
  );
  // As many scenes are asked as there are places for them.
  expect(bridge.publicScenes).toHaveBeenCalledWith(3);
  expect(captions(container)).toEqual([
    ['lookStore.kind.scene', 'Scene aurora'],
    ['lookStore.kind.theme', 'Jade temple'],
    ['lookStore.kind.scene', 'Scene neon-horizon'],
    // Neon Horizon is already on the wall from the catalog: not twice.
    ['lookStore.kind.scene', 'Still nebula-heart'],
  ]);
  expect(tiles(container)[0]).toHaveClass('is-lead');
  expect(tiles(container)[1]).toHaveClass('is-theme');
  // The signed-in gallery is never asked from here.
  expect(bridge.galleryPicture).not.toHaveBeenCalled();
  expect(bridge.listGallery).not.toHaveBeenCalled();
});

it('reads a look’s name and kind aloud, and a public scene’s once, on its press', async () => {
  bridge.publicScenes.mockResolvedValue([scene('aurora')]);
  const { container } = renderWall([THEME, 'scene']);
  await screen.findByRole('button', {
    name: 'plus.signedOut.sceneGet:Scene aurora',
  });
  const [look, publicScene] = tiles(container);
  expect(look.querySelector('figcaption')).not.toHaveAttribute('aria-hidden');
  expect(publicScene.querySelector('figcaption')).toHaveAttribute(
    'aria-hidden',
    'true',
  );
});

it('with no public scene the scene places are the shipped stills', async () => {
  bridge.publicScenes.mockResolvedValue([]);
  const { container } = renderWall([THEME, 'scene', KNOB, 'scene']);
  await waitFor(() =>
    expect(
      container.querySelector('img[src="neon-horizon.jpg"]'),
    ).not.toBeNull(),
  );
  expect(captions(container)).toEqual([
    ['lookStore.kind.theme', 'Jade temple'],
    ['lookStore.kind.scene', 'Still neon-horizon'],
    ['lookStore.part.knob', 'Chronograph'],
    ['lookStore.kind.scene', 'Still nebula-heart'],
  ]);
  expect(container.querySelector('button')).toBeNull();
  expect(bridge.publicScenePoster).not.toHaveBeenCalled();
});

it('paints the looks at once and holds the scene places while the list is asked', () => {
  // A list still on its way.
  bridge.publicScenes.mockReturnValue(
    new Promise(() => {
      /* never settles */
    }),
  );
  const { container } = renderWall([THEME, 'scene', 'scene', KNOB]);
  expect(tiles(container)).toHaveLength(4);
  expect(
    tiles(container).map((tile) => tile.classList.contains('is-waiting')),
  ).toEqual([false, true, true, false]);
  expect(tiles(container)[0]).toHaveClass('is-lead');
  expect(tiles(container)[0].querySelector('img')).toHaveAttribute(
    'src',
    'jade-temple.jpg',
  );
});

it('plays a clip only on a hover or a focus, and only of a scene that has one', async () => {
  bridge.publicScenes.mockResolvedValue([
    scene('aurora'),
    scene('lake', false),
  ]);
  const { container } = renderWall(['scene', 'scene']);
  const aurora = await screen.findByRole('button', {
    name: 'plus.signedOut.sceneGet:Scene aurora',
  });
  expect(bridge.publicSceneClip).not.toHaveBeenCalled();
  fireEvent.pointerEnter(aurora.closest('figure') as HTMLElement);
  await waitFor(() =>
    expect(
      container.querySelector('video.signed-out__scene-clip'),
    ).not.toBeNull(),
  );
  expect(bridge.publicSceneClip).toHaveBeenCalledWith(AUTHOR, 'aurora');
  fireEvent.pointerLeave(aurora.closest('figure') as HTMLElement);
  await waitFor(() => expect(container.querySelector('video')).toBeNull());
  // A scene with no clip asks for none, by pointer or keyboard.
  const lake = screen.getByRole('button', {
    name: 'plus.signedOut.sceneGet:Scene lake',
  });
  act(() => lake.focus());
  fireEvent.pointerEnter(lake.closest('figure') as HTMLElement);
  expect(bridge.publicSceneClip).toHaveBeenCalledTimes(1);
  // The keyboard plays one that has.
  act(() => aurora.focus());
  await waitFor(() => expect(bridge.publicSceneClip).toHaveBeenCalledTimes(2));
});

it('a press on a scene is the way in', async () => {
  bridge.publicScenes.mockResolvedValue([scene('aurora')]);
  const { onOpen } = renderWall([THEME, 'scene']);
  fireEvent.click(
    await screen.findByRole('button', {
      name: 'plus.signedOut.sceneGet:Scene aurora',
    }),
  );
  expect(onOpen).toHaveBeenCalledTimes(1);
});
