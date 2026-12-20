/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { CSSProperties, ReactNode } from 'react';
import type { IVoicingSettings } from '../../../../../common/constants';
import { HelpEqGraphCard } from '../../../../help/live/HelpEqGraph';
import { HELP_EQ_FILTERS } from '../../../../help/live/helpEqState';
import LayerTabRow, { type ILayerTab } from '../../../../eq/LayerTabRow';
import type { ITuneDustSource } from '../../../../soundChat/tuneDust';
import { useTranslation } from '../../../../utils/I18nContext';
import '../../../../styles/GraphCard.scss';

export type TCardTab = 'graph' | 'bands' | 'preset' | 'tone';

const nothing = () => undefined;
/** The card's row of tabs. */
const ROW = 42;
/** The air round an open tab's page (`.graph-card-panel__scroll`). */
const INSET = 10;

interface ITourGraphCardProps {
  width: number;
  height: number;
  tab?: TCardTab;
  /** The playing preset's name, beside the Preset tab. */
  preset: string;
  /** That preset's own line on the graph. */
  voicing?: IVoicingSettings;
  /** A measurement forming over the graph. */
  dust?: ITuneDustSource;
  /** The open tab's tools, at the row's end. */
  tools?: ReactNode;
  /** What stands in the graph's place on the other three tabs. */
  children?: ReactNode;
}

/**
 * The graph's card under a page, as 2.7 has it (`GraphCard`): the row of
 * tabs along its top, and the graph, or what `children` draw in its place.
 */
export default function TourGraphCard({
  width,
  height,
  tab = 'graph',
  preset,
  voicing,
  dust,
  tools = null,
  children,
}: ITourGraphCardProps) {
  const { t } = useTranslation();
  const tabs: ILayerTab<TCardTab>[] = [
    {
      key: 'graph',
      label: t('graph.card.graph'),
      icon: 'graph',
      tabId: 'tour-27-graph',
    },
    {
      key: 'bands',
      label: t('eq.tabs.bands'),
      icon: 'eqBars',
      meta: String(Object.keys(HELP_EQ_FILTERS).length),
      tabId: 'tour-27-bands',
    },
    {
      key: 'preset',
      label: t('eq.tabs.preset'),
      icon: 'genre',
      meta: preset,
      tabId: 'tour-27-preset',
    },
    {
      key: 'tone',
      label: t('eq.tone'),
      icon: 'waveform',
      tabId: 'tour-27-tone',
    },
  ];
  const row = (
    <div className="graph-card-tabs">
      <LayerTabRow
        tabs={tabs}
        active={tab}
        onSelect={nothing}
        ariaLabel={t('graph.card.aria')}
        tools={tools}
      />
    </div>
  );
  const open = height - ROW;
  return (
    <div className="tour-window__graph" style={{ width, height }}>
      {tab === 'graph' ? (
        <>
          {row}
          <HelpEqGraphCard
            size={{ width, height: open }}
            isIdle
            voicing={voicing}
            dust={dust}
          />
        </>
      ) : (
        // `GraphCardEqPanel`'s card, the open tab in the graph's place.
        <div className="graph-wrapper graph-card-panel" style={{ height }}>
          <div className="graph-card-panel__row">{row}</div>
          <div
            className="graph-card-panel__scroll"
            style={
              {
                '--bands-rail-height': `${open - 2 * INSET}px`,
              } as CSSProperties
            }
          >
            {children}
          </div>
        </div>
      )}
    </div>
  );
}
