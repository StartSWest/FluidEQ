/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useLayoutEffect, useRef } from 'react';
import { useLookStore } from '../store/lookStoreState';
import { canShow, jumpInShow } from './showPlayer';
import { showCurrent, useRowDrag } from './showRows';
import { moveInShow, removeFromShow, useThemeShow } from './showStore';
import ThemeShowArt from './ThemeShowArt';
import ThemeShowRowView from './ThemeShowRowView';
import { useShowName } from './themeShowWords';

/**
 * The themes in the show, in their order: pressed to go to one, dragged by
 * the row, or moved with the arrow keys on its handle. One the account cannot wear now stays where
 * it is, marked, and the show passes over it.
 */
export default function ThemeShowList({ current }: { current: string }) {
  const { items } = useThemeShow();
  const nameOf = useShowName();
  // Read for its changes: what may be worn follows the account.
  useLookStore();
  const { over, dragOf } = useRowDrag(moveInShow);
  const list = useRef<HTMLOListElement>(null);
  // Opened on the theme that is on, and not on the first of sixty (Ivan,
  // 2026-12-25). The panel takes the height it was left at a moment after its
  // rows are in it; from the first press or turn of the wheel on, the list is
  // where the hand puts it.
  useLayoutEffect(() => {
    const box = list.current;
    if (!box) {
      return undefined;
    }
    const taken = new AbortController();
    const sizes = new ResizeObserver(() => showCurrent(box));
    const { signal } = taken;
    const leave = () => {
      sizes.disconnect();
      taken.abort();
    };
    box.addEventListener('wheel', leave, { signal, passive: true });
    box.addEventListener('pointerdown', leave, { signal });
    box.addEventListener('keydown', leave, { signal });
    showCurrent(box);
    sizes.observe(box);
    return leave;
  }, []);
  return (
    <ol className="theme-show-list" ref={list}>
      {items.map((item, at) => (
        <ThemeShowRowView
          key={item.id}
          picture={<ThemeShowArt id={item.id} />}
          name={nameOf(item)}
          isNow={item.id === current}
          waits={!canShow(item.id)}
          isOver={over === item.id}
          onMove={(step) => moveInShow(item.id, at + step)}
          onRemove={() => removeFromShow(item.id)}
          onGo={() => jumpInShow(item.id)}
          drag={dragOf(item.id, at)}
        />
      ))}
    </ol>
  );
}
