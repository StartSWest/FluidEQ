/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  keepPlace,
  recallPlace,
  savePlaces,
  type TLibraryPlaceSurface,
} from './libraryPlaces';

export interface ILibraryPlaceMemory {
  /** The row the reader last opened out of this view. */
  readonly activeId: string | undefined;
  readonly setActiveId: (id: string | undefined) => void;
  /** Records the row being opened, before the view is torn down for it. */
  readonly rememberActive: (id: string) => void;
  /** Records the scroll, from the scroll handler. */
  readonly remember: (element: HTMLElement) => void;
  /** Pays a restore still owed, for a view whose height may have changed
   * without a render (its pane resized). */
  readonly settle: () => void;
  /** Gives up a restore still owed: the view is being moved on purpose. */
  readonly release: () => void;
}

/**
 * The scroll and the marked row of the view keyed `resetKey`, put back when
 * the view mounts or becomes another list, and recorded as the reader goes
 * (`libraryPlaces.ts`).
 *
 * THE SCROLL IS OWED UNTIL THE VIEW CAN HOLD IT. Coming back is a fresh
 * mount, and a list asks the store for its rows: until they answer it has
 * none, so the scroller is as tall as its pane and a remembered 40 000px
 * was clamped to 0 - and nothing assigned it again when the rows came. That
 * is why every visit after an app restart, or after the Library had been
 * let go while nothing played, opened at the top. The offset is now owed:
 * assigned at the key's change and again after every render and every
 * resize of the pane (`settle`), until the scroller reaches it, and dropped
 * the moment the reader scrolls themselves.
 *
 * `onPlaced` is the view's own: it works out which rows to mount for the
 * offset just assigned. `onReset` runs whenever the view becomes a
 * different list.
 */
export const useLibraryPlace = ({
  surface,
  resetKey,
  elementRef,
  onPlaced,
  onReset,
  isAnswered = false,
}: {
  surface: TLibraryPlaceSurface;
  resetKey: string;
  elementRef: RefObject<HTMLElement | null>;
  onPlaced: (element: HTMLElement) => void;
  onReset?: () => void;
  /**
   * The list this key asks for has answered, so the view is as tall as it
   * will be: an offset it still cannot reach is deeper than the list now
   * goes (rows gone since), and is given up at the end it reaches rather
   * than pinning the scroller there at every render until the reader moves.
   */
  isAnswered?: boolean;
}): ILibraryPlaceMemory => {
  const [activeId, setActiveId] = useState<string | undefined>(
    () => recallPlace(surface, resetKey)?.activeId,
  );
  /** The offset still to reach, or nothing once it has been. */
  const owedRef = useRef<number | undefined>(undefined);
  /** What the scroller took the last time it was assigned: the scroll event
   * that assignment fires is the view's own, never the reader's. */
  const assignedRef = useRef<number | undefined>(undefined);
  const onPlacedRef = useRef(onPlaced);
  onPlacedRef.current = onPlaced;
  const onResetRef = useRef(onReset);
  onResetRef.current = onReset;
  const isAnsweredRef = useRef(isAnswered);
  isAnsweredRef.current = isAnswered;

  const settle = useCallback(() => {
    const element = elementRef.current;
    const owed = owedRef.current;
    if (!element || owed === undefined) {
      return;
    }
    // `scrollTop` rather than `scrollTo`, which jsdom does not implement.
    element.scrollTop = owed;
    assignedRef.current = element.scrollTop;
    onPlacedRef.current(element);
    if (Math.abs(element.scrollTop - owed) <= 1 || isAnsweredRef.current) {
      owedRef.current = undefined;
    }
  }, [elementRef]);

  const release = useCallback(() => {
    owedRef.current = undefined;
  }, []);

  /**
   * Back to where the reader left this list, or to the top. A layout effect:
   * coming back is a fresh mount, and restoring after paint shows one frame
   * of the top before it jumps. Keyed on what the list MEANS, never on its
   * rows, which change under a scan several times a second.
   */
  useLayoutEffect(() => {
    const place = recallPlace(surface, resetKey);
    setActiveId(place?.activeId);
    onResetRef.current?.();
    owedRef.current = place?.scrollTop ?? 0;
    settle();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new list, and only that
  }, [resetKey]);

  // After every render while something is owed: the render that brings the
  // rows is the one that makes the scroller tall enough. A comparison when
  // nothing is.
  useLayoutEffect(() => {
    if (owedRef.current !== undefined) {
      settle();
    }
  });

  /**
   * Where the reader is, recorded as they go — never off an element being
   * torn down, whose `scrollTop` an ancestor collapsing for one frame has
   * already zeroed. Saving zero looks exactly like never having scrolled.
   */
  const remember = useCallback(
    (element: HTMLElement) => {
      if (owedRef.current !== undefined) {
        const assigned = assignedRef.current;
        if (
          assigned !== undefined &&
          Math.abs(element.scrollTop - assigned) <= 1
        ) {
          // The echo of a restore still under way: the place stays the one
          // being restored.
          return;
        }
        owedRef.current = undefined;
      }
      keepPlace(surface, resetKey, {
        scrollTop: element.scrollTop,
        activeId: recallPlace(surface, resetKey)?.activeId,
      });
    },
    [resetKey, surface],
  );

  const rememberActive = useCallback(
    (id: string) => {
      setActiveId(id);
      keepPlace(surface, resetKey, {
        scrollTop:
          owedRef.current ??
          elementRef.current?.scrollTop ??
          recallPlace(surface, resetKey)?.scrollTop ??
          0,
        activeId: id,
      });
      savePlaces();
    },
    [elementRef, resetKey, surface],
  );

  // To storage when a scroll comes to rest and when the view goes: never per
  // frame, because storage is written on the thread drawing the scroll.
  useEffect(() => {
    const element = elementRef.current;
    element?.addEventListener('scrollend', savePlaces);
    return () => {
      element?.removeEventListener('scrollend', savePlaces);
      savePlaces();
    };
  }, [elementRef]);

  return { activeId, setActiveId, rememberActive, remember, settle, release };
};
