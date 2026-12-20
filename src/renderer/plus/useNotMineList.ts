/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { GALLERY_PAGE_SIZE } from 'common/plusGallery';
import type { IGalleryList } from './galleryStore';
import type { TGalleryLocalScene } from './useGalleryLocalScenes';

/**
 * "Not mine yet" as the member means it: the scenes they have not added
 * (Ivan, 2026-11-29: "I added all and still showing"). The server answers it
 * by what the account keeps for good (`owns_scene`), which a Plus member
 * keeps nothing of: every official card said Added under the chip, because
 * an official scene's add is a copy on this computer that the server never
 * hears about. So a scene with a copy here — Added, or a newer version to
 * update to — leaves the list on this side too.
 *
 * Taking rows out of a paged list can leave a page with nothing to show, and
 * More then visibly does nothing. So the list asks for further pages, one
 * answer at a time, until it has a page's worth more to show than when More
 * was pressed, or the server has nothing left.
 */
export default function useNotMineList(
  list: IGalleryList,
  localById: ReadonlyMap<string, TGalleryLocalScene>,
  active: boolean,
  listKey: string,
  loadMore: () => void,
): { list: IGalleryList; loadMore: () => void } {
  const shown = useMemo(
    () =>
      active
        ? list.scenes.filter((scene) => !localById.has(scene.lookId))
        : list.scenes,
    [active, list.scenes, localById],
  );
  // How many the member is waiting to see, per list asked for.
  const [wanted, setWanted] = useState({
    key: listKey,
    count: GALLERY_PAGE_SIZE,
  });
  const target = wanted.key === listKey ? wanted.count : GALLERY_PAGE_SIZE;

  const fillsUp =
    active &&
    list.loaded &&
    !list.loading &&
    list.more &&
    list.error === undefined &&
    list.moreError === undefined &&
    shown.length < target;
  // The store hands a new `loadMore` every render; asking again is decided by
  // `fillsUp` turning true — each answer turns it false while it loads, and
  // true again if the page it brought still leaves the member short.
  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;
  useEffect(() => {
    if (fillsUp) {
      loadMoreRef.current();
    }
  }, [fillsUp]);

  const more = useCallback(() => {
    if (active) {
      setWanted({ key: listKey, count: shown.length + GALLERY_PAGE_SIZE });
    }
    loadMoreRef.current();
  }, [active, listKey, shown.length]);

  return {
    list: active
      ? {
          ...list,
          scenes: shown,
          // Still filling: the grid says it is loading rather than empty.
          loading: list.loading || fillsUp,
        }
      : list,
    loadMore: more,
  };
}
