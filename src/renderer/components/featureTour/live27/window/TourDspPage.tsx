/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ComponentProps, ReactNode } from 'react';
import { DspPageDrawing } from '../../../../help/live/dspOverviewFigure';
import helpEqState from '../../../../help/live/helpEqState';
import { FluidEqProviderWrapper } from '../../../../utils/FluidEqContext';
import { useTranslation } from '../../../../utils/I18nContext';
import TourGraphCard, { type TCardTab } from './TourGraphCard';
import { TOUR_PANE } from './TourPane';
import TourWindow, { TOUR_COLUMN } from './TourWindow';

const VALUE = helpEqState();
/** The card's height under the page, where a walk asks for none. */
const GRAPH = 250;
/** The chain's bar over the page, which the pane stands under. */
export const DSP_BAR = 55;

/**
 * The DSP page with the graph's card under it, and Tune with AI's pane
 * beside the two of them once it is open, as `SoundChatColumn` stands it:
 * from the chain's bar down to the card's foot.
 */
export default function TourDspPage({
  playing,
  presetId = 'pop',
  card,
  graph = GRAPH,
  pane,
  open,
}: {
  /** What the chain's picker names where its preset is in no list. */
  playing?: string;
  /** The factory preset playing. */
  presetId?: 'pop' | 'jazz';
  /** The card's open tab and what it shows; the graph where there is none. */
  card?: { tab: TCardTab; body: ReactNode };
  /**
   * The card's height under the page; none for a stage too tall to share
   * the column with it (the Equaliser's, its dials under its graph).
   */
  graph?: number;
  /** What stands beside the page (`TourPane`). */
  pane?: ReactNode;
  /** A stage open in place of the Maximizer, lit in the rail. */
  open?: ComponentProps<typeof DspPageDrawing>['open'];
}) {
  const { t } = useTranslation();
  const isOpen = pane !== undefined;
  return (
    <FluidEqProviderWrapper value={VALUE}>
      <TourWindow place="dsp">
        <div
          className="tour-window__page"
          style={{ height: TOUR_COLUMN.height - 2 - graph }}
        >
          <DspPageDrawing
            playing={playing}
            presetId={presetId}
            isTuning={isOpen}
            open={open}
            pane={
              isOpen && (
                <div className="sound-chat-room" style={{ width: TOUR_PANE }} />
              )
            }
          />
        </div>
        {graph > 0 && (
          <TourGraphCard
            width={TOUR_COLUMN.width - 2 - (isOpen ? TOUR_PANE : 0)}
            height={graph}
            preset={playing ?? t(`dsp.eqPreset.${presetId}`)}
            tab={card?.tab}
          >
            {card?.body}
          </TourGraphCard>
        )}
        {pane}
      </TourWindow>
    </FluidEqProviderWrapper>
  );
}
