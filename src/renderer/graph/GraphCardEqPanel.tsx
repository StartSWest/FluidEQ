/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useState } from 'react';
import '../styles/MainContent.scss';
import '../styles/MultiSelect.scss';
import EqLayerTools from '../eq/EqLayerTools';
import EqPageView from '../eq/EqPageView';
import { type TEqLayerTab } from '../eq/eqLayerTab';
import { EqRowSlotContext } from '../eq/eqRowSlot';
import useEqPageActions from '../eq/useEqPageActions';
import useEqPageBands from '../eq/useEqPageBands';
import type { TWorkspaceTab } from '../workspaceTabs';
import GraphCardTabs from './GraphCardTabs';

interface IGraphCardEqPanelProps {
  page: TWorkspaceTab;
  tab: TEqLayerTab;
}

/**
 * One of the EQ page's three tabs in the graph's card under a page, in the
 * graph's place: the bands and their sliders, the presets to browse, or the
 * Tone's dials, with the open tab's tools at the end of the card's row.
 *
 * The EQ page's own markup, bands and actions (`EqPageView`,
 * `useEqPageBands`, `useEqPageActions`): every value they show and change is
 * the window's one EQ, so a band moved here is the band the EQ page shows,
 * and the selection is the same selection. The EQ page and this card are
 * never mounted together — the card has no tabs on the EQ page, where the
 * graph stands above the page.
 *
 * It wears the graph's card class, so every rule that places that card —
 * the seam with the page, its corners, the floor the split counts under it
 * (`measureGraphMargins`) — places this one the same and nothing moves when
 * a tab changes. The row stands above the box that scrolls, as on the EQ
 * page (`eqRowSlot.ts`), so a long page of presets never takes it away.
 */
const GraphCardEqPanel = ({ page, tab }: IGraphCardEqPanelProps) => {
  const bands = useEqPageBands();
  const actions = useEqPageActions(bands);
  const [rowSlot, setRowSlot] = useState<HTMLDivElement | null>(null);
  return (
    <div className="graph-wrapper graph-card-panel">
      <div ref={setRowSlot} className="graph-card-panel__row" />
      <div className="graph-card-panel__scroll">
        <EqRowSlotContext.Provider value={rowSlot}>
          <EqPageView
            bands={bands}
            actions={actions}
            tab={tab}
            row={
              <GraphCardTabs
                page={page}
                active={tab}
                bandCount={bands.frequencySortedFilters.length}
                tools={
                  <EqLayerTools tab={tab} bands={bands} actions={actions} />
                }
              />
            }
          />
        </EqRowSlotContext.Provider>
      </div>
    </div>
  );
};

export default GraphCardEqPanel;
