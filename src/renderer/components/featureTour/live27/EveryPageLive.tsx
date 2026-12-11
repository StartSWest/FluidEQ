/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { HelpEqBands } from '../../../help/live/eqPageParts';
import { useTranslation } from '../../../utils/I18nContext';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import TourDspPage from './window/TourDspPage';
import { TourPresetTab, TourToneTab } from './window/TourEqTabs';
import type { TCardTab } from './window/TourGraphCard';
import TourLibraryPage from './window/TourLibraryPage';

/**
 * Your EQ on every page, walked: on the DSP page the graph's card turns to
 * the bands, the presets and the Tone by its tabs; on the Library the same
 * card is there, on the tab that page was left on.
 */
const CARD = '.tour-window__graph';
const TABS = `${CARD} .eq-layer-tabs__list`;
const GRID = `${TABS}, ${CARD} .eq-preset-tab__groups, ${CARD} .eq-preset-tab__cell:nth-child(-n + 4)`;
const TONES = `${TABS}, ${CARD} .eq-flat-editor`;
/** The tabs and the bands under them, near enough to read. */
const NEAR = `${TABS}, ${CARD} .bandWrapper:nth-child(-n + 6)`;
const tabAt = (at: number) => `${CARD} .eq-layer-tabs__tab:nth-child(${at})`;
export const PAGES_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.2, spot: TABS },
  {
    point: 1,
    seconds: 2.2,
    focus: `${TABS}, ${CARD} .graph-plot`,
    spot: tabAt(2),
    press: 'left',
  },
  {
    point: 1,
    seconds: 3,
    focus: NEAR,
    spot: `${CARD} .bandWrapper:nth-child(3)`,
  },
  { point: 2, seconds: 2, focus: NEAR, spot: tabAt(3), press: 'left' },
  {
    point: 2,
    seconds: 2.8,
    focus: GRID,
    spot: `${CARD} [data-preset-id="jazz"]`,
    press: 'left',
  },
  { point: 2, seconds: 2.4, focus: GRID, spot: tabAt(4), press: 'left' },
  { point: 2, seconds: 2.6, focus: TONES, spot: `${CARD} .eq-flat-editor` },
  {
    point: 3,
    seconds: 2.4,
    spot: '.window-titlebar [data-place="library"]',
    press: 'left',
  },
  { point: 3, seconds: 3.6, spot: CARD },
];
const BANDS = 2;
const PRESET = 4;
const JAZZ = 5;
const TONE = 6;
const ELSEWHERE = 8;
/** A preset pressed on the DSP page's own card. */
export const PAGES_STILL = JAZZ;

const tabOf = (shot: number): TCardTab => {
  if (shot < BANDS) {
    return 'graph';
  }
  if (shot < PRESET) {
    return 'bands';
  }
  return shot < TONE ? 'preset' : 'tone';
};

export default function EveryPageLive({ shot }: IWalkDrawingProps) {
  const { t } = useTranslation();
  const tab = tabOf(shot);
  const playing = shot >= JAZZ ? 'jazz' : 'pop';
  const preset = t(`dsp.eqPreset.${playing}`);
  if (shot >= ELSEWHERE) {
    return (
      <TourLibraryPage
        plays={1}
        preset={preset}
        graph={{ tab: 'bands', body: <HelpEqBands /> }}
      />
    );
  }
  const body = {
    graph: undefined,
    bands: <HelpEqBands />,
    preset: <TourPresetTab playing={playing} />,
    tone: <TourToneTab />,
  }[tab];
  return <TourDspPage presetId={playing} card={{ tab, body }} graph={320} />;
}
