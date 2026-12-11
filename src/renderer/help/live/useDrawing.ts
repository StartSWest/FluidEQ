/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useContext, useEffect, useState, type RefObject } from 'react';
import { HelpDrawsContext, HelpScrollContext } from '../HelpColumn';
import { askForTurn, keepDrawn } from './drawingTurns';

/** A figure is drawn once it is this near what shows, above or below. */
const NEAR = '100% 0px';

const CAN_WATCH = typeof IntersectionObserver !== 'undefined';

/** Whether `element` is within `margin` of what the article shows. */
const useWithin = (
  element: RefObject<Element | null>,
  margin: string,
): boolean => {
  const root = useContext(HelpScrollContext);
  const [isWithin, setWithin] = useState(!CAN_WATCH);
  useEffect(() => {
    const target = element.current;
    if (!target || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    // Measured on the article itself (`HelpScrollContext`): an observer of
    // the window would be told only once the figure was already showing,
    // because the article clips everything below its own edge.
    const observer = new IntersectionObserver(
      (entries) => {
        const latest = entries[entries.length - 1];
        if (latest) {
          setWithin(latest.isIntersecting);
        }
      },
      { root, rootMargin: margin },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [element, root, margin]);
  return isWithin;
};

/**
 * Whether a live figure is drawn, and whether any of it shows.
 *
 * Drawn from when the reader is within a screen of it, in its turn
 * (`askForTurn`), and kept after they go on (`keepDrawn`), so coming back to
 * it draws nothing. Something of it shows while some of it is on screen and
 * nothing is over the guide: what moves in it moves only then
 * (`HelpShowsContext`).
 */
export default function useDrawing(element: RefObject<Element | null>): {
  isDrawn: boolean;
  isShowing: boolean;
} {
  const isNear = useWithin(element, NEAR);
  const isOnScreen = useWithin(element, '0px');
  const draws = useContext(HelpDrawsContext);
  const [isDrawn, setDrawn] = useState(!CAN_WATCH);
  useEffect(() => {
    const target = element.current;
    if (!target || isDrawn || !isNear) {
      return undefined;
    }
    return askForTurn(target, () => setDrawn(true));
  }, [element, isDrawn, isNear]);
  useEffect(
    () => (isDrawn && !isNear ? keepDrawn(() => setDrawn(false)) : undefined),
    [isDrawn, isNear],
  );
  return { isDrawn, isShowing: isOnScreen && draws };
}
