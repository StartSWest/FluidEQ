/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { CSSProperties } from 'react';
import {
  HELP_PLAYING,
  HELP_RECORD_SONGS,
} from '../../../../help/live/libraryFigureData';
import LibraryColumnChooser from '../../../../library/LibraryColumnChooser';
import LibraryPlayingBars from '../../../../library/LibraryPlayingBars';
import {
  COLUMN_LABEL_KEYS,
  columnTemplate,
  type TColumnWidths,
  type TLibraryColumn,
} from '../../../../library/libraryColumns';
import { formatDuration } from '../../../../library/tags/tagTime';
import { useTranslation } from '../../../../utils/I18nContext';

const nothing = () => undefined;

const COLUMNS: readonly TLibraryColumn[] = ['artist', 'album', 'time'];

/**
 * The songs' table with its column lines, one of them being dragged:
 * the header and rows as `LibraryListView` and `LibraryTrackRow` draw
 * them, class for class, on widths given in pixels as a dragged table's
 * are (`columnTemplate`). The list reads the store, so the rows are its
 * markup on the made-up record.
 */
export default function TourSongTable({
  widths,
  dragged,
}: {
  widths: TColumnWidths;
  /** The column whose edge is being dragged. */
  dragged?: TLibraryColumn;
}) {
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
          column === dragged ? ' is-dragging' : ''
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
}
