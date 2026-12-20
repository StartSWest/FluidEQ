/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ComponentProps, ReactNode } from 'react';
import { HelpEqPage } from '../../../../help/live/eqPageFigures';
import helpEqState from '../../../../help/live/helpEqState';
import { FluidEqProviderWrapper } from '../../../../utils/FluidEqContext';
import TourWindow, { TOUR_COLUMN, TOUR_WINDOW } from './TourWindow';

const VALUE = helpEqState();

/** How much of the page the bands take under the graph. */
const EDITOR = 350;

/**
 * The EQ page in its window: the graph over the bands, with the panel at
 * the right open on `side`'s cards, or folded.
 */
export default function TourEqPage({
  side,
  editor = EDITOR,
  graph,
  over,
}: {
  side?: ReactNode;
  /** The bands' share, where a walk gives the graph more of the page. */
  editor?: number;
  graph?: ComponentProps<typeof HelpEqPage>['graph'];
  /** What hangs over the window. */
  over?: ReactNode;
}) {
  const right = side ? TOUR_WINDOW.side : TOUR_WINDOW.fold;
  return (
    <FluidEqProviderWrapper value={VALUE}>
      <TourWindow place="eq" side={side} over={over}>
        <HelpEqPage
          width={TOUR_WINDOW.width - TOUR_WINDOW.rail - right - 2}
          height={TOUR_COLUMN.height - 2}
          editor={editor}
          graph={graph}
        />
      </TourWindow>
    </FluidEqProviderWrapper>
  );
}
