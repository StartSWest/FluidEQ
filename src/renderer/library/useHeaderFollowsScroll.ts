/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, type RefObject } from 'react';

/**
 * The details table's headings move sideways with its rows.
 *
 * The headings stand outside the rows' scroller, which keeps them in view
 * while the rows scroll down; so a sideways scroll of either is copied to
 * the other. The rows scroll with the wheel, the bar and a touchpad; the
 * headings only when the keyboard reaches a line off screen, which the
 * browser scrolls into view by itself. Setting the same offset again fires
 * no scroll, so the two never chase each other.
 */
const useHeaderFollowsScroll = (
  headerRef: RefObject<HTMLElement | null>,
  bodyRef: RefObject<HTMLElement | null>,
) => {
  const rowsScrolled = useCallback(
    (body: HTMLElement) => {
      const header = headerRef.current;
      if (header && header.scrollLeft !== body.scrollLeft) {
        header.scrollLeft = body.scrollLeft;
      }
    },
    [headerRef],
  );
  const headerScrolled = useCallback(
    (header: HTMLElement) => {
      const body = bodyRef.current;
      if (body && body.scrollLeft !== header.scrollLeft) {
        body.scrollLeft = header.scrollLeft;
      }
    },
    [bodyRef],
  );
  return { rowsScrolled, headerScrolled };
};

export default useHeaderFollowsScroll;
