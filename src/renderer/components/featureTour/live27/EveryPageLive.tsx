/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { HelpEqBands } from '../../../help/live/eqPageParts';
import { HELP_EQ_FILTERS } from '../../../help/live/helpEqState';
import { useTranslation } from '../../../utils/I18nContext';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import useTurning from '../walk/useTurning';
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
/** The third band, lit and dragged up while its moment plays. */
const DRAGGED_AT = 2;
const DRAGGED = 2;
/** How far the third band is dragged up, in dB over where it stood. */
const DRAGGED_BY_DB = 6;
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

/** The third band from the bottom, the one step 1 moves (`HelpEqBands`). */
const DRAGGED_BAND = Object.values(HELP_EQ_FILTERS).sort(
  (a, b) => a.frequency - b.frequency,
)[DRAGGED];

export default function EveryPageLive({ shot }: IWalkDrawingProps) {
  const { t } = useTranslation();
  // Step 1 says to move a band right there: its slider goes up while lit.
  const dragged = useTurning(shot === DRAGGED_AT);
  const gains =
    DRAGGED_BAND && shot === DRAGGED_AT
      ? { [DRAGGED_BAND.id]: DRAGGED_BAND.gain + DRAGGED_BY_DB * dragged }
      : {};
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
    bands: <HelpEqBands gains={gains} />,
    preset: <TourPresetTab playing={playing} />,
    tone: <TourToneTab />,
  }[tab];
  return <TourDspPage presetId={playing} card={{ tab, body }} graph={320} />;
}
