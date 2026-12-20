/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';

interface ITourMenuAtProps {
  /** The part it hangs from, by selector inside the window. */
  target: string;
  /**
   * Where on that part: at a share of its width from the left, as a
   * right-click opens it; with its right edge under the part's, as a
   * button's own list hangs; over its middle; or above it from its left.
   */
  at: 'press' | 'under' | 'over' | 'above';
  children: ReactNode;
}

/** Air between a menu and the window's edges. */
const EDGE = 12;

/**
 * A menu or a list hanging from a part of a walk's window, where the app's
 * own `AnchoredMenu` would stand it over the real window: that one is drawn
 * over the page itself, which a picture of a window cannot use. Found from
 * the part as it is laid out, and kept inside the window.
 */
export default function TourMenuAt({ target, at, children }: ITourMenuAtProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number }>();

  useLayoutEffect(() => {
    const menu = ref.current;
    const win = menu?.closest<HTMLElement>('.tour-window');
    const part = win?.querySelector(target);
    if (!menu || !win || !part) {
      return;
    }
    // In the window's own pixels, whatever scale the camera draws it at.
    const origin = win.getBoundingClientRect();
    const scale = origin.width / win.offsetWidth;
    const box = part.getBoundingClientRect();
    const left = (box.left - origin.left) / scale;
    const top = (box.top - origin.top) / scale;
    const wide = box.width / scale;
    const tall = box.height / scale;
    const asked = {
      press: { left: left + Math.min(wide * 0.3, 260), top: top + tall * 0.6 },
      under: {
        left: left + wide - menu.offsetWidth,
        top: top + tall + 6,
      },
      over: {
        left: left + wide / 2 - menu.offsetWidth / 2,
        top: top - 6 - menu.offsetHeight,
      },
      above: { left, top: top - 6 - menu.offsetHeight },
    }[at];
    const next = {
      left: Math.round(
        Math.max(
          EDGE,
          Math.min(asked.left, win.offsetWidth - EDGE - menu.offsetWidth),
        ),
      ),
      top: Math.round(
        Math.max(
          EDGE,
          Math.min(asked.top, win.offsetHeight - EDGE - menu.offsetHeight),
        ),
      ),
    };
    setPlace((before) =>
      before && before.left === next.left && before.top === next.top
        ? before
        : next,
    );
    // Again whenever what it holds changes: another page of a menu is
    // another height.
  }, [at, children, target]);

  return (
    <div
      ref={ref}
      className="tour-window__menu"
      style={{ ...place, visibility: place ? undefined : 'hidden' }}
    >
      {children}
    </div>
  );
}
