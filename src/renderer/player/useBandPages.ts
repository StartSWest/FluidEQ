/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useCallback, useRef, useState } from 'react';

/**
 * The amp's row of bands, a page of ten at a time (`MiniBands`): whether it
 * runs on past either edge, and the way to the next page. `readPages` is for
 * whoever knows that the row, or what is in it, changed its length.
 */
const useBandPages = () => {
  const rowRef = useRef<HTMLDivElement>(null);
  // Whether the row runs on past either edge: the arrow on that side is
  // there to press only then. Read from the row on every scroll and change
  // of size — never from a guess at how far a smooth scroll has got.
  const [shown, setShown] = useState({ canBack: false, canOn: false });
  const readPages = useCallback(() => {
    const row = rowRef.current;
    if (!row) {
      return;
    }
    const canBack = row.scrollLeft > 1;
    const canOn = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
    setShown((was) =>
      was.canBack === canBack && was.canOn === canOn ? was : { canBack, canOn },
    );
  }, []);

  /** A page of ten bands on, or back, as far as the row goes. */
  const turnPage = useCallback((direction: -1 | 1) => {
    const row = rowRef.current;
    row?.scrollBy({ left: direction * row.clientWidth, behavior: 'smooth' });
  }, []);

  return { rowRef, readPages, turnPage, ...shown };
};

export type IBandPages = ReturnType<typeof useBandPages>;

export default useBandPages;
