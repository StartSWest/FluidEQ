/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useRef, useState } from 'react';
import { UpNextPane } from '../../../help/live/libraryPaneFigures';
import MenuIcon from '../../../icons/MenuIcon';
import { useTranslation } from '../../../utils/I18nContext';
import useTourFrames from '../useTourFrames';
import type { IWalkDrawingProps } from '../walk/WalkFigure';
import type { IWalkShot } from '../walk/walkShots';
import { TUNE_SONG } from './tuneSong';
import TourLibraryPage from './window/TourLibraryPage';
import TourMenuAt from './window/TourMenuAt';
import TourSongMenu from './window/TourSongMenu';
import TourSongTable from './window/TourSongTable';

/**
 * The Library's menus and columns, walked on its Songs: a playlist in the
 * rail right-clicked, a column's edge dragged with the others keeping
 * their widths, and a song of Up next right-clicked.
 */
const PLAYLIST = 'Night drive';
const LIST = `.library-rail__item[title="${PLAYLIST}"]`;
const HEADING = '.library-list__header [data-column="artist"]';
const QUEUED = '.library-up-next__list .library-up-next__entry';
export const LIBRARY_SHOTS: readonly IWalkShot[] = [
  { point: 1, seconds: 2.4, spot: LIST, press: 'right' },
  {
    point: 1,
    seconds: 3.4,
    // The menu alone, so the camera comes close enough to read it.
    focus: '.library-list__menu',
    spot: '.library-list__menu',
  },
  {
    point: 2,
    seconds: 2,
    focus: HEADING,
    spot: `${HEADING} .library-list__resize`,
  },
  {
    point: 2,
    seconds: 4,
    focus: '.library-list__header, .library-list__row:nth-child(-n + 5)',
    spot: HEADING,
  },
  { point: 3, seconds: 2.4, spot: `${QUEUED}:nth-child(4)`, press: 'right' },
  {
    point: 3,
    seconds: 3.6,
    focus: '.library-up-next__list, .library-list__menu',
    spot: '.library-list__menu',
  },
];
const LIST_MENU = 1;
const DRAG = 3;
const SONG_MENU = 5;
/** A playlist's menu. */
export const LIBRARY_STILL = LIST_MENU;

/** Artist's width before the drag and after it. */
const NARROW = 150;
const WIDE = 290;
const DRAG_SECONDS = 2.6;

/** Artist's width, drawn out over the drag's moment and left there. */
const useArtistWidth = (shot: number) => {
  const [width, setWidth] = useState(NARROW);
  const began = useRef<number | undefined>(undefined);
  useTourFrames(
    (seconds) => {
      if (shot < DRAG) {
        began.current = undefined;
      } else if (shot === DRAG) {
        began.current ??= seconds;
      }
      const share =
        shot === DRAG && began.current !== undefined
          ? Math.min(1, (seconds - began.current) / DRAG_SECONDS)
          : Number(shot > DRAG);
      const eased = share * share * (3 - 2 * share);
      setWidth(Math.round(NARROW + (WIDE - NARROW) * eased));
    },
    { fps: 24, still: 0 },
  );
  return width;
};

/**
 * A playlist's right-click menu, as `PlaylistMenu` draws it: the real one
 * hangs off the press and reads the listener's playlists.
 */
const PlaylistMenuStill = () => {
  const { t } = useTranslation();
  const row = (
    icon: 'play' | 'queueAdd' | 'pencil' | 'trash',
    word: string,
  ) => (
    <button type="button">
      <MenuIcon name={icon} className="library-list__menu-icon" />
      <span>{word}</span>
    </button>
  );
  return (
    <div className="library-list__menu" role="menu">
      <p className="library-list__menu-subject">{PLAYLIST}</p>
      {row('play', t('library.play'))}
      {row('queueAdd', t('library.queueAdd'))}
      <div className="library-list__menu-rule" role="none" />
      {row('pencil', t('library.playlist.rename'))}
      {row('trash', t('library.playlist.delete'))}
    </div>
  );
};

export default function LibraryMenusLive({ shot }: IWalkDrawingProps) {
  const { t } = useTranslation();
  const artist = useArtistWidth(shot);
  return (
    <TourLibraryPage
      plays={1}
      preset={t('dsp.eqPreset.pop')}
      songs={{
        table: (
          <TourSongTable
            widths={{ title: 300, artist, album: 190, time: 80 }}
            dragged={shot === DRAG - 1 || shot === DRAG ? 'artist' : undefined}
          />
        ),
        side: <UpNextPane />,
      }}
      menu={
        (shot === LIST_MENU && (
          <TourMenuAt target={LIST} at="press">
            <PlaylistMenuStill />
          </TourMenuAt>
        )) ||
        (shot === SONG_MENU && (
          <TourMenuAt target={`${QUEUED}:nth-child(4)`} at="press">
            <TourSongMenu page="song" own={TUNE_SONG} isQueued />
          </TourMenuAt>
        ))
      }
    />
  );
}
