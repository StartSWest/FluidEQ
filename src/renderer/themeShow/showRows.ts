/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { type LiHTMLAttributes, useState } from 'react';

/** What a dragged row carries, so nothing else dropped here moves one. */
const DRAG_TYPE = 'application/x-fluideq-show-theme';

/**
 * The theme that is on, in the middle of what the list shows. By where the
 * rows are laid and not by where they are seen: the panel grows as it opens.
 */
export const showCurrent = (list: HTMLElement) => {
  const row = list.querySelector<HTMLElement>('[aria-current]');
  if (row) {
    const above = row.offsetTop - list.offsetTop;
    // eslint-disable-next-line no-param-reassign -- where a list is scrolled to is written on it
    list.scrollTop = above - (list.clientHeight - row.offsetHeight) / 2;
  }
};

/** The show's rows dragged one over another: `onMove` puts one in another's place. */
export const useRowDrag = (onMove: (id: string, target: number) => void) => {
  const [over, setOver] = useState<string>();
  const dragOf = (id: string, at: number): LiHTMLAttributes<HTMLLIElement> => ({
    draggable: true,
    onDragStart: (event) => {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData(DRAG_TYPE, id);
    },
    onDragOver: (event) => {
      if (event.dataTransfer.types.includes(DRAG_TYPE)) {
        event.preventDefault();
        setOver(id);
      }
    },
    onDragLeave: () => setOver(undefined),
    onDragEnd: () => setOver(undefined),
    onDrop: (event) => {
      setOver(undefined);
      const dragged = event.dataTransfer.getData(DRAG_TYPE);
      if (dragged) {
        event.preventDefault();
        onMove(dragged, at);
      }
    },
  });
  return { over, dragOf };
};
