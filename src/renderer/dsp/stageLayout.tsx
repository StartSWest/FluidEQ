/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { createContext, ReactNode, useContext } from 'react';

const ArrangedStagesContext = createContext(false);

/**
 * A page where stages are edited: the DSP page, the Gaming tab, the Mic page
 * (`_dspStageScope.scss`). Help and What's New draw the same cards in figures
 * of their own, where a theme's devices are never drawn: a card there is
 * FluidEQ's own whatever is worn. Imported from outside this checkout too, by
 * this file and this name.
 */
export const ArrangedStages = ({ children }: { children: ReactNode }) => (
  <ArrangedStagesContext.Provider value>
    {children}
  </ArrangedStagesContext.Provider>
);

/** Whether a card is on a page where stages are edited, and not in a figure. */
export const useIsStagePage = (): boolean => useContext(ArrangedStagesContext);
