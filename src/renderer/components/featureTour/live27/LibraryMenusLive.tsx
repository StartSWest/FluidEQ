/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { LibraryShell } from '../../../help/live/libraryFigures';
import {
  HELP_PLAYING,
  HELP_RECORD_SONGS,
} from '../../../help/live/libraryFigureData';
import MenuIcon from '../../../icons/MenuIcon';
import LibraryColumnChooser from '../../../library/LibraryColumnChooser';
import LibraryPlayingBars from '../../../library/LibraryPlayingBars';
import {
  COLUMN_LABEL_KEYS,
  columnTemplate,
  type TColumnWidths,
  type TLibraryColumn,
} from '../../../library/libraryColumns';
import { formatDuration } from '../../../library/tags/tagTime';
import { useTranslation } from '../../../utils/I18nContext';
import TextInput from '../../../widgets/TextInput';
import useTourFrames from '../useTourFrames';

const nothing = () => undefined;

const COLUMNS: readonly TLibraryColumn[] = ['artist', 'album', 'time'];
/** Artist's width as the hand drags it, narrow to wide and back. */
const NARROW = 130;
const WIDE = 250;
const DRAG_SECONDS = 5;
/** The playlist right-clicked, in the rail's order. */
const MENU_PLAYLIST = 'Night drive';
/** How long the menu shows its actions, then its Rename page. */
const PAGE_SECONDS = 3.4;

/** Artist's width at `seconds`: eased out and back, with a rest at each end. */
const artistWidthAt = (seconds: number) => {
  const phase = (seconds % DRAG_SECONDS) / DRAG_SECONDS;
  const swing = Math.min(
    1,
    Math.max(0, Math.sin(phase * Math.PI * 2) * 0.6 + 0.5),
  );
  return Math.round(NARROW + (WIDE - NARROW) * swing);
};

/**
 * The songs' table with its column lines, the second one being dragged:
 * the header and rows as `LibraryListView` and `LibraryTrackRow` draw
 * them, class for class, on widths given in pixels as a dragged table's
 * are (`columnTemplate`). The list reads the store, so the rows are its
 * markup on the made-up record.
 */
const SongTable = ({ widths }: { widths: TColumnWidths }) => {
  const { t } = useTranslation();
  const heading = (column: 'title' | TLibraryColumn, label: string) => (
    <span
      key={column}
      role="columnheader"
      className={`library-list__col library-list__col--${column}${
        column === 'time' ? ' is-numeric' : ''
      }`}
      data-column={column}
    >
      <span className="library-list__sort-label">{label}</span>
      <span
        role="separator"
        aria-orientation="vertical"
        className={`library-list__resize${
          column === 'artist' ? ' is-dragging' : ''
        }`}
      />
    </span>
  );
  return (
    <div
      className="library-list library-list--songs"
      role="table"
      style={
        {
          '--library-columns': columnTemplate(COLUMNS, widths),
        } as CSSProperties
      }
    >
      <div className="library-list__header" role="row">
        <span
          role="columnheader"
          className="library-list__col library-list__col--no is-numeric"
        >
          <span className="library-list__sort-label">#</span>
        </span>
        {heading('title', t('library.column.title'))}
        {COLUMNS.map((column) => heading(column, t(COLUMN_LABEL_KEYS[column])))}
        <span
          role="columnheader"
          className="library-list__col library-list__col--menu"
        >
          <LibraryColumnChooser columns={COLUMNS} onToggle={nothing} />
        </span>
      </div>
      <div className="library-list__body" role="rowgroup">
        {HELP_RECORD_SONGS.map((song, at) => {
          const isPlaying = song.id === HELP_PLAYING.id;
          return (
            <div
              key={song.id}
              role="row"
              className={`library-list__row${at % 2 === 1 ? ' is-even' : ''}${
                isPlaying
                  ? ' library-list__row--selected library-list__row--playing'
                  : ''
              }`}
            >
              <span
                role="cell"
                className="library-list__col library-list__col--no"
              >
                <span className="library-list__no-play">
                  {isPlaying ? (
                    <span className="library-list__playing-mark">
                      <LibraryPlayingBars />
                    </span>
                  ) : (
                    <span className="library-list__track-no">
                      {song.trackNo}
                    </span>
                  )}
                </span>
              </span>
              <span
                role="cell"
                className="library-list__col library-list__col--title"
              >
                <span className="library-list__title-text">
                  <span className="library-list__title-label">
                    {song.title}
                  </span>
                </span>
              </span>
              <span
                role="cell"
                className="library-list__col library-list__col--artist"
              >
                <span className="library-artist-link">{song.artist}</span>
              </span>
              <span
                role="cell"
                className="library-list__col library-list__col--album"
              >
                {song.album}
              </span>
              <span
                role="cell"
                className="library-list__col library-list__col--time is-numeric"
              >
                {formatDuration(song.durationMs ?? 0)}
              </span>
              <span
                role="cell"
                className="library-list__col library-list__col--menu"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};

/**
 * A playlist's right-click menu, as `PlaylistMenu` draws it, on its actions
 * or on its Rename page: the real one hangs off the press and reads the
 * listener's playlists.
 */
const PlaylistMenuStill = ({ isRenaming }: { isRenaming: boolean }) => {
  const { t } = useTranslation();
  return (
    <div
      className="library-list__menu tour-live27-library__menu"
      role="menu"
      aria-label={t('library.playlist.actions')}
    >
      {isRenaming ? (
        <>
          <button type="button" className="library-list__menu-back">
            <MenuIcon name="back" className="library-list__menu-icon" />
            <span>{t('library.playlist.rename')}</span>
          </button>
          <div className="library-list__menu-field">
            <TextInput
              value={MENU_PLAYLIST}
              ariaLabel={t('library.playlist.newName')}
              placeholder={t('library.playlist.newName')}
              isDisabled={false}
              errorMessage=""
              handleChange={nothing}
              handleSubmit={nothing}
              handleEscape={nothing}
            />
            <button type="button" className="button small">
              {t('library.playlist.rename')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="library-list__menu-subject">{MENU_PLAYLIST}</p>
          <button type="button">
            <MenuIcon name="play" className="library-list__menu-icon" />
            <span>{t('library.play')}</span>
          </button>
          <button type="button">
            <MenuIcon name="queueAdd" className="library-list__menu-icon" />
            <span>{t('library.queueAdd')}</span>
          </button>
          <div className="library-list__menu-rule" role="none" />
          <button type="button">
            <MenuIcon name="pencil" className="library-list__menu-icon" />
            <span>{t('library.playlist.rename')}</span>
          </button>
          <button type="button">
            <MenuIcon name="trash" className="library-list__menu-icon" />
            <span>{t('library.playlist.delete')}</span>
          </button>
        </>
      )}
    </div>
  );
};

/**
 * The Library on its Songs shelf as 2.7 has it: the table's Artist column
 * dragged wider and back by its line, the other columns keeping their
 * widths, and a playlist in the rail right-clicked, its menu walking from
 * its actions to its Rename page. The page around them is the guide's
 * drawing of the Library (`LibraryShell`), on the made-up library.
 */
export default function LibraryMenusLive() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [artist, setArtist] = useState(WIDE);
  const [isRenaming, setRenaming] = useState(false);
  const [menuAt, setMenuAt] = useState<{ left: number; top: number }>();
  useTourFrames(
    (seconds) => {
      const width = artistWidthAt(seconds);
      setArtist((before) => (before === width ? before : width));
      const renaming = Math.floor(seconds / PAGE_SECONDS) % 2 === 1;
      setRenaming((before) => (before === renaming ? before : renaming));
    },
    { fps: 24, still: DRAG_SECONDS / 4 },
  );

  // The menu hangs off the playlist it was opened on, as the real one hangs
  // off its press (`AnchoredMenu` opens it upward where there is no room
  // below): beside the row in the rail, wherever the rail laid it out.
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) {
      return;
    }
    const row = [
      ...root.querySelectorAll<HTMLElement>('.library-rail__item'),
    ].find((item) => item.title === MENU_PLAYLIST);
    if (!row) {
      return;
    }
    // The rail scrolled to its playlists, as it is after a scroll down to
    // reach one: on a page this short they stand under its shelves.
    const rail = root.querySelector<HTMLElement>('.library-rail__scroll');
    if (rail) {
      rail.scrollTop = rail.scrollHeight;
    }
    // Read in the drawing's own pixels whatever zoom the figure draws it at.
    const origin = root.getBoundingClientRect();
    const scale = root.offsetWidth > 0 ? origin.width / root.offsetWidth : 1;
    const box = row.getBoundingClientRect();
    const next = {
      left: Math.round((box.left - origin.left + box.width * 0.62) / scale),
      // Its foot at the row, standing up over the shelves: the rail's
      // playlists sit at the page's foot, where a menu hanging down would
      // fall out of the picture.
      top: Math.round((box.top - origin.top + box.height * 0.3) / scale),
    };
    setMenuAt((before) =>
      before && before.left === next.left && before.top === next.top
        ? before
        : next,
    );
  }, []);

  const widths: TColumnWidths = {
    title: 200,
    artist,
    album: 170,
    time: 70,
  };
  return (
    <div ref={rootRef} className="tour-live27-library">
      <LibraryShell browseMode="song" viewMode="list" height={330}>
        <SongTable widths={widths} />
      </LibraryShell>
      {menuAt && (
        <div className="tour-live27-library__anchor" style={menuAt}>
          <PlaylistMenuStill isRenaming={isRenaming} />
        </div>
      )}
    </div>
  );
}
