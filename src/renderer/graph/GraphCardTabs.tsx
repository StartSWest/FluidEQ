/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026> <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { type ReactNode } from 'react';
import { useEqLayerTabList } from '../eq/EqLayerTabs';
import LayerTabRow, { type ILayerTab } from '../eq/LayerTabRow';
import { useTranslation } from '../utils/I18nContext';
import type { TWorkspaceTab } from '../workspaceTabs';
import { setGraphCardTab, type TGraphCardTab } from './graphCardTab';

/** The Graph tab's id, which the graph's card names as its label. */
export const GRAPH_CARD_GRAPH_TAB_ID = 'graph-card-tab-graph';

interface IGraphCardTabsProps {
  page: TWorkspaceTab;
  active: TGraphCardTab;
  bandCount: number;
  /** The open EQ tab's tools (`EqLayerTools`); none on the Graph tab. */
  tools?: ReactNode;
}

/**
 * The tabs along the top of the graph's card under a page (Ivan,
 * 2026-12-09: "on top we add those tabs, first one is graph, the others are
 * the ones on the main page"): the graph, then the EQ page's own three —
 * Your EQ with its band count, Preset with the playing preset's name, Tone —
 * each opening that tab's page in the card in place of the graph, beside
 * whatever page is open above it. The EQ page's row with one tab in front.
 */
const GraphCardTabs = ({
  page,
  active,
  bandCount,
  tools,
}: IGraphCardTabsProps) => {
  const { t } = useTranslation();
  const graph: ILayerTab<TGraphCardTab> = {
    key: 'graph',
    label: t('graph.card.graph'),
    icon: 'graph',
    tabId: GRAPH_CARD_GRAPH_TAB_ID,
  };
  const tabs: ILayerTab<TGraphCardTab>[] = [
    graph,
    ...useEqLayerTabList(bandCount),
  ];
  return (
    <div className="graph-card-tabs">
      <LayerTabRow
        tabs={tabs}
        active={active}
        onSelect={(tab) => setGraphCardTab(page, tab)}
        ariaLabel={t('graph.card.aria')}
        tools={tools}
      />
    </div>
  );
};

export default GraphCardTabs;
