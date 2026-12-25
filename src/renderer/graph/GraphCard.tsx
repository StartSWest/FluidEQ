/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type ReactElement, type ReactNode } from 'react';
import '../styles/GraphCard.scss';
import { useFluidEqContext } from '../utils/FluidEqContext';
import type { TWorkspaceTab } from '../workspaceTabs';
import GraphCardEqPanel from './GraphCardEqPanel';
import GraphCardTabs from './GraphCardTabs';
import { useGraphCardStanding, useGraphCardTab } from './graphCardTab';

/** The card's row over the graph itself: the Graph tab open, no tools. */
const GraphTabRow = ({ page }: { page: TWorkspaceTab }) => {
  const { filters } = useFluidEqContext();
  return (
    <GraphCardTabs
      page={page}
      active="graph"
      bandCount={Object.keys(filters).length}
    />
  );
};

interface IGraphCardProps {
  /**
   * The page the graph's card stands under, which gives it its tabs; none
   * where the graph is the EQ page's head or fills the window, which have
   * no page beside them to keep.
   */
  underPage?: TWorkspaceTab;
  /**
   * The graph, with the card's row to stand at its top (`head`). Always
   * built here, in one place in the tree, so the graph is never mounted
   * again when the card's row comes or goes — on the way into full screen
   * and out — and a scene on it keeps playing.
   */
  renderChart: (head: ReactNode) => ReactElement;
}

/**
 * The graph's card: the graph, or under a page the tab chosen on its row
 * (`graphCardTab.ts`), one of the EQ page's three in the graph's place.
 */
const GraphCard = ({ underPage, renderChart }: IGraphCardProps) => {
  // Read whatever the card stands under, as a hook must be; above the EQ page
  // and in full screen there are no tabs, and the value goes unused.
  const tab = useGraphCardTab(underPage ?? 'eq');
  useGraphCardStanding(underPage);
  if (underPage === undefined) {
    return renderChart(undefined);
  }
  if (tab !== 'graph') {
    return <GraphCardEqPanel page={underPage} tab={tab} />;
  }
  return renderChart(<GraphTabRow page={underPage} />);
};

export default GraphCard;
