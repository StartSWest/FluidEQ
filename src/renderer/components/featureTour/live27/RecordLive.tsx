/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useTranslation } from '../../../utils/I18nContext';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import { TunePane, TUNE_MOMENTS } from './TuneLive';
import { TUNE_SONG } from './tuneSong';
import TourDspPage from './window/TourDspPage';
import TourLibraryPage from './window/TourLibraryPage';
import TourMenuAt from './window/TourMenuAt';
import TourSongMenu from './window/TourSongMenu';

/**
 * A song's own preset, walked: Keep for this song on the draft Tune with AI
 * made, the preset playing by itself when that song does and the listener's
 * own sound coming back with the next, and where it is found by hand, first
 * in the song's Choose a sound.
 */
const DRAFT = '.sound-chat__draft, .sound-card';
const PLATE = '.wave-preset__plate';
const ROW = '.library-list__row[data-tour-row="1"]';
const TITLE = `${ROW} .library-list__col--title`;
const LIST = `${TITLE}, .library-list__menu`;
const PLAYS = `.titlebar-nav, ${TITLE}, .library-hero__title`;
export const RECORD_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 1.8, spot: '.sound-chat__draft' },
  {
    point: 1,
    seconds: 2.8,
    focus: DRAFT,
    spot: '.sound-chat__draft-keep',
    press: 'left',
  },
  { point: 1, seconds: 2.4, focus: DRAFT, spot: '.sound-chat__draft' },
  { point: 2, seconds: 2.4, spot: '.library-list__row--playing' },
  { point: 2, seconds: 2.8, focus: PLAYS, spot: PLATE },
  { point: 2, seconds: 3, focus: PLAYS, spot: PLATE },
  { point: 3, seconds: 2.2, spot: ROW, press: 'right' },
  {
    point: 3,
    seconds: 2.4,
    focus: LIST,
    spot: '[data-tour="sound"]',
    press: 'left',
  },
  {
    point: 3,
    seconds: 2.4,
    focus: LIST,
    spot: '[data-tour="choose"]',
    press: 'left',
  },
  { point: 3, seconds: 3.2, focus: LIST, spot: '[data-tour="own"]' },
];
const KEPT = 2;
const SONG_ON = 3;
const NEXT_ON = 5;
const MENU = 7;
const SOUND = 8;
const CHOOSE = 9;
export const RECORD_STILL = CHOOSE;

const pageAt = (shot: number) => {
  if (shot === SOUND) {
    return 'sound';
  }
  return shot === CHOOSE ? 'choose' : 'song';
};

export default function RecordLive({ shot }: IWalkDrawingProps) {
  const { t } = useTranslation();
  if (shot < SONG_ON) {
    return (
      <TourDspPage
        playing={TUNE_SONG}
        pane={
          <TunePane
            shot={shot >= KEPT ? TUNE_MOMENTS.kept : TUNE_MOMENTS.draft}
          />
        }
      />
    );
  }
  const isNext = shot === NEXT_ON;
  return (
    <TourLibraryPage
      plays={isNext ? 2 : 1}
      preset={isNext ? t('dsp.eqPreset.pop') : TUNE_SONG}
      menu={
        shot >= MENU && (
          <TourMenuAt target={ROW} at="press">
            <TourSongMenu page={pageAt(shot)} own={TUNE_SONG} />
          </TourMenuAt>
        )
      }
    />
  );
}
