/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState, type CSSProperties } from 'react';
import LayerTabRow, { type ILayerTab } from '../../../eq/LayerTabRow';
import { HelpEqBands } from '../../../help/live/eqPageParts';
import DspOverviewDrawing from '../../../help/live/dspOverviewFigure';
import helpEqState, { HELP_EQ_FILTERS } from '../../../help/live/helpEqState';
import { HelpEqGraphCard } from '../../../help/live/HelpEqGraph';
import { FluidEqProviderWrapper } from '../../../utils/FluidEqContext';
import { useTranslation } from '../../../utils/I18nContext';
import useTourFrames from '../useTourFrames';
import '../../../styles/GraphCard.scss';

const nothing = () => undefined;
const VALUE = helpEqState();
const WIDTH = 1080;
const CARD_HEIGHT = 240;
const TAB_SECONDS = 4;

type TTab = 'graph' | 'bands' | 'preset' | 'tone';

/**
 * The DSP page with the graph's card under it, its tabs opening the graph
 * and the bands in turn: the guide's own drawings of both pages, on made-up
 * data, with the row of tabs the app draws there (`LayerTabRow`).
 */
export default function EveryPageLive() {
  const { t } = useTranslation();
  const [tab, setTab] = useState<TTab>('graph');
  useTourFrames(
    (seconds) => {
      const next = Math.floor(seconds / TAB_SECONDS) % 2 ? 'bands' : 'graph';
      setTab((before) => (before === next ? before : next));
    },
    { fps: 4, still: 0 },
  );
  const tabs: ILayerTab<TTab>[] = [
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
      meta: t('dsp.eqPreset.pop'),
      tabId: 'tour-27-preset',
    },
    {
      key: 'tone',
      label: t('eq.tone'),
      icon: 'waveform',
      tabId: 'tour-27-tone',
    },
  ];
  return (
    <FluidEqProviderWrapper value={VALUE}>
      <div className="tour-live27-pages" style={{ width: WIDTH }}>
        <div className="tour-live27-pages__page">
          <DspOverviewDrawing />
        </div>
        <div className="tour-live27-pages__card">
          <div className="graph-card-tabs">
            <LayerTabRow
              tabs={tabs}
              active={tab}
              onSelect={nothing}
              ariaLabel={t('graph.card.aria')}
              tools={null}
            />
          </div>
          <div
            className="tour-live27-pages__body"
            style={
              {
                height: CARD_HEIGHT,
                '--editor-height': `${CARD_HEIGHT}px`,
              } as CSSProperties
            }
          >
            {tab === 'graph' ? (
              <HelpEqGraphCard
                size={{ width: WIDTH, height: CARD_HEIGHT }}
                isIdle
              />
            ) : (
              <HelpEqBands />
            )}
          </div>
        </div>
      </div>
    </FluidEqProviderWrapper>
  );
}
