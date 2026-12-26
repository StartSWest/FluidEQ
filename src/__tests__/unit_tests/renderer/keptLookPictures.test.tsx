/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { act, render } from '@testing-library/react';
import { useState } from 'react';
import type { IScenePack } from 'common/scenePacks';
import {
  readyLookPictures,
  resetLookThumbnails,
  useLookThumbnail,
  type ILookThumbnailRef,
} from 'renderer/graph/lookThumbnails';

/**
 * The picker's pictures are drawn once and kept on this computer (Ivan,
 * 2026-12-25: "all things there need to be cached and load faster"). Every
 * session drew all sixty illustrated styles again, one by one, in sight.
 */
const mockDraw = jest.fn(async (_pack: IScenePack) => ({
  blob: new Blob(['a frame']),
  uncompiled: false,
}));
jest.mock('renderer/graph/sceneStillClient', () => ({
  drawShowcaseInWorker: (pack: IScenePack) => mockDraw(pack),
}));
jest.mock('renderer/graph/sceneHealth', () => ({
  isSceneRenderingAvailable: () => true,
}));

/** The window's database, as much of it as is asked for; outlives a session. */
const shelf = new Map<string, unknown>();
const answering = <TAnswer,>(answer: () => TAnswer) => {
  const request = Object.assign(new EventTarget(), {
    result: undefined as TAnswer | undefined,
  });
  Promise.resolve()
    .then(() => {
      request.result = answer();
      return request.dispatchEvent(new Event('success'));
    })
    .catch(() => undefined);
  return request;
};
const database = {
  transaction: () => ({
    objectStore: () => ({
      getAll: () => answering(() => [...shelf.values()]),
      put: (value: unknown, id: string) =>
        answering(() => {
          shelf.set(id, value);
        }),
    }),
  }),
};

const styleOf = (
  version: string,
  more: Partial<ILookThumbnailRef> = {},
): ILookThumbnailRef => ({
  lookId: 'graph-arcade',
  version,
  load: async () => ({}) as IScenePack,
  ...more,
});

/** Every tile is in sight. */
const inSight = (tell: (entries: { isIntersecting: boolean }[]) => void) => ({
  observe: () => tell([{ isIntersecting: true }]),
  disconnect: () => undefined,
});
const realObserver = window.IntersectionObserver;

let addresses = 0;
const names = ['indexedDB', 'createImageBitmap', 'OffscreenCanvas'] as const;

beforeEach(() => {
  jest.clearAllMocks();
  resetLookThumbnails();
  shelf.clear();
  addresses = 0;
  Object.assign(window, {
    indexedDB: { open: () => answering(() => database) },
    IntersectionObserver: jest.fn(inSight),
    createImageBitmap: async () => ({ close: () => undefined }),
    OffscreenCanvas: jest.fn(() => ({
      getContext: () => ({ drawImage: () => undefined }),
      convertToBlob: async () => new Blob(['small'], { type: 'image/webp' }),
    })),
  });
  URL.createObjectURL = () => {
    addresses += 1;
    return `blob:${addresses}`;
  };
});
afterEach(() => {
  names.forEach((name) => Reflect.deleteProperty(window, name));
  Object.assign(window, { IntersectionObserver: realObserver });
  Reflect.deleteProperty(URL, 'createObjectURL');
});

/** FluidEQ opened again: nothing in its memory, and the shelf as it was. */
const session = () => resetLookThumbnails();
const settled = () =>
  act(async () => {
    for (let turn = 0; turn < 30; turn += 1) {
      // eslint-disable-next-line no-await-in-loop -- each turn lets the next answer come
      await Promise.resolve();
    }
  });

/** Each state a tile was seen in, from its first frame on. */
const tile = async (picture: ILookThumbnailRef) => {
  const seen: string[] = [];
  const Tile = () => {
    const [element, setElement] = useState<HTMLElement | null>(null);
    const now = useLookThumbnail(picture, element);
    seen.push(now.state === 'ready' ? now.url : now.state);
    return <span ref={setElement} />;
  };
  const { unmount } = render(<Tile />);
  await settled();
  unmount();
  return seen;
};

it('draws a picture once, and has it from the first frame of every session after', async () => {
  const first = await tile(styleOf('1'));
  expect(first[0]).toBe('loading');
  expect(first[first.length - 1]).toBe('blob:1');
  expect(mockDraw).toHaveBeenCalledTimes(1);

  session();
  await act(async () => readyLookPictures());
  const seen = await tile(styleOf('1'));
  expect(new Set(seen)).toEqual(new Set(['blob:2']));
  expect(mockDraw).toHaveBeenCalledTimes(1);
});

it('draws a new version once, in the place of the one before', async () => {
  await tile(styleOf('1'));
  session();
  await tile(styleOf('2'));
  expect(mockDraw).toHaveBeenCalledTimes(2);
  expect(shelf.size).toBe(1);
  session();
  await tile(styleOf('2'));
  expect(mockDraw).toHaveBeenCalledTimes(2);
});

it('draws again what another FluidEQ drew, and passes over what is not a picture', async () => {
  await tile(styleOf('1'));
  const [[id, kept]] = [...shelf];
  shelf.set(id, { ...(kept as object), app: '0.0.1' });
  shelf.set('broken', { key: 'broken@1' });
  session();
  await tile(styleOf('1'));
  expect(mockDraw).toHaveBeenCalledTimes(2);
});

it('leaves the first word to the picture its maker published', async () => {
  await tile(styleOf('1'));
  const bridge = {
    galleryPicture: jest.fn(async () => 'fluideq-media:published'),
  };
  const real = window.electron;
  Object.assign(window, { electron: { ipcRenderer: bridge } });
  session();
  await act(async () => readyLookPictures());
  const seen = await tile(
    styleOf('1', {
      published: { authorId: 'a', sceneId: 's', version: 1 },
    }),
  );
  Object.assign(window, { electron: real });
  expect(seen[0]).toBe('loading');
  expect(seen[seen.length - 1]).toBe('fluideq-media:published');
});

it('draws as before where nothing can be kept', async () => {
  Reflect.deleteProperty(window, 'indexedDB');
  const seen = await tile(styleOf('1'));
  expect(seen[seen.length - 1]).toBe('blob:1');
  expect(shelf.size).toBe(0);
});
