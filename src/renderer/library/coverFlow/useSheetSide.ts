/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The sheet the window wears and which side of it, as one word: '' with none.
 * What is painted once in the sheet's colours, a texture say, is painted again
 * when it changes. Read off the root, which `wornSheet.ts` marks last of all,
 * with the colours already there.
 */
import { useSyncExternalStore } from 'react';

const MARKS = ['data-theme-sheet', 'data-window-ink'];

const read = (): string => {
  const [sheet, ink] = MARKS.map((mark) =>
    document.documentElement.getAttribute(mark),
  );
  return sheet ? `${sheet} ${ink ?? ''}` : '';
};

const subscribe = (listener: () => void) => {
  const marked = new MutationObserver(listener);
  marked.observe(document.documentElement, { attributeFilter: MARKS });
  return () => marked.disconnect();
};

const useSheetSide = (): string =>
  useSyncExternalStore(subscribe, read, () => '');

export default useSheetSide;
