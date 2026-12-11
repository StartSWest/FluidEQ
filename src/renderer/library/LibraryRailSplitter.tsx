/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useRef, useState } from 'react';
import KaraokePaneSplitter from '../karaoke/KaraokePaneSplitter';
import { useTranslation } from '../utils/I18nContext';
import {
  RAIL_DEFAULT_WIDTH,
  RAIL_MAX,
  RAIL_MIN,
  RAIL_WIDTH_KEY,
  readPersistedText,
  writePersistedText,
} from './libraryWorkspacePrefs';

const clampRail = (width: number) =>
  Math.min(RAIL_MAX, Math.max(RAIL_MIN, width));

export interface ILibraryRailWidth {
  width: number;
  isResizing: boolean;
  /** Where the width is remembered: each page's rail keeps its own. */
  storageKey: string;
  setWidth: (width: number) => void;
  setIsResizing: (isResizing: boolean) => void;
}

/**
 * A studio rail's width: dragged at its edge, remembered for the next
 * session under `storageKey`, and a flag the page wears while the drag is on
 * so the rail's own width transition stands still under the pointer. The
 * Library's shelves and the Scenes tab's places are one rail design, so one
 * width rule; each remembers its own. A rail whose rows carry more than a
 * name (the Mic tab's: a meter, a delay and a switch beside each) starts
 * wider, at `initialWidth`, until it is dragged.
 */
export const useRailWidth = (
  storageKey: string,
  initialWidth = RAIL_DEFAULT_WIDTH,
): ILibraryRailWidth => {
  const [width, setWidth] = useState(() => {
    const stored = Number(readPersistedText(storageKey));
    return Number.isFinite(stored) && stored > 0
      ? clampRail(stored)
      : clampRail(initialWidth);
  });
  const [isResizing, setIsResizing] = useState(false);
  return { width, isResizing, storageKey, setWidth, setIsResizing };
};

/** The shelf rail's width (`useRailWidth`), kept as the Library's. */
export const useLibraryRailWidth = (): ILibraryRailWidth =>
  useRailWidth(RAIL_WIDTH_KEY);

/**
 * How far past its narrowest the edge is pulled before the rail folds: far
 * enough that a drag which only meant "as narrow as it goes" stays open.
 */
const FOLD_PULL = 56;

interface ILibraryRailSplitterProps {
  rail: ILibraryRailWidth;
  /**
   * The rail pulled in past its narrowest, on a page whose rail folds: it
   * closes there, at the width it was before the pull, so its pin brings
   * back the rail that was left.
   */
  onFold?: () => void;
}

/**
 * The rail's edge as a splitter (Ivan, 2026-11-15: "we need a resizable
 * splitter here", over a folder tree whose names were cut). The karaoke
 * panes' and the queue's splitter, so the three drag and step alike: a
 * delta from where the drag began, arrows by the keyboard. Dragging right
 * widens the rail, which is anchored left. The Scenes tab's rail wears it
 * too, placed by its own page's stylesheet (`PlusRail.scss`).
 */
export default function LibraryRailSplitter({
  rail,
  onFold,
}: ILibraryRailSplitterProps) {
  const { t } = useTranslation();
  /** The width the drag started from: the splitter reports a delta. */
  const startRef = useRef(rail.width);
  /**
   * The width the last step asked for, written once the drag ends - never
   * on every move, which would write localStorage synchronously on the
   * thread drawing the drag. A ref, because a keyboard step is start, drag
   * and end in one handler, where the end still sees the old state.
   */
  const draggedToRef = useRef(rail.width);
  return (
    <div className="library-rail__splitter">
      <KaraokePaneSplitter
        orientation="vertical"
        ariaLabel={t('library.rail.resize')}
        valuePercent={((rail.width - RAIL_MIN) / (RAIL_MAX - RAIL_MIN)) * 100}
        onStart={() => {
          startRef.current = rail.width;
          rail.setIsResizing(true);
        }}
        onDrag={(delta) => {
          if (onFold && startRef.current + delta < RAIL_MIN - FOLD_PULL) {
            // The fold takes this splitter away, so no end will be told.
            rail.setWidth(startRef.current);
            rail.setIsResizing(false);
            onFold();
            return;
          }
          const next = clampRail(startRef.current + delta);
          draggedToRef.current = next;
          rail.setWidth(next);
        }}
        onEnd={() => {
          rail.setIsResizing(false);
          writePersistedText(rail.storageKey, String(draggedToRef.current));
        }}
      />
    </div>
  );
}
