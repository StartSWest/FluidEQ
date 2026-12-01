/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A new gallery catalog (a publication, a takedown, the hour's counts) makes
 * the lists on screen ask again — main answers them from the new copy on this
 * computer — and a list nobody shows is not asked for until it is shown.
 */

import { act, renderHook } from '@testing-library/react';
import type { IGalleryQuery, IGalleryScene } from 'common/plusGallery';
import type { TGalleryListOutcome } from 'main/ipc/plusGallery';
import { resetGalleryStore, useGalleryList } from 'renderer/plus/galleryStore';

const scene = (sceneId: string) =>
  ({
    lookId: `member:someone:${sceneId}`,
    sceneId,
  }) as unknown as IGalleryScene;

let asks: IGalleryQuery[];
let answer: TGalleryListOutcome;
let catalogChanged: (() => void) | undefined;
let unsubscribed: number;

beforeEach(() => {
  resetGalleryStore();
  asks = [];
  unsubscribed = 0;
  catalogChanged = undefined;
  answer = { ok: true, scenes: [scene('one')], more: false };
  window.electron = {
    ipcRenderer: {
      listGallery: async (query: IGalleryQuery) => {
        asks.push(query);
        return answer;
      },
      onGalleryCatalogChanged: (listener: () => void) => {
        catalogChanged = listener;
        return () => {
          unsubscribed += 1;
          catalogChanged = undefined;
        };
      },
    },
  } as unknown as typeof window.electron;
});

it('asks again for the list on screen when the catalog changes', async () => {
  const view = renderHook(() => useGalleryList({ sort: 'liked' }));
  await act(async () => undefined);
  expect(asks).toHaveLength(1);
  answer = { ok: true, scenes: [scene('one'), scene('two')], more: false };
  await act(async () => catalogChanged?.());
  expect(asks).toHaveLength(2);
  expect(view.result.current.list.scenes).toHaveLength(2);
  // Nobody listening any more: the window stops hearing the catalog.
  view.unmount();
  expect(unsubscribed).toBe(1);
  expect(catalogChanged).toBeUndefined();
});
