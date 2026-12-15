/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IAlbumNamesRow } from '../../../common/library/albumNames';
import { isPlaceholderName } from '../../../common/library/tagFix';
import { useTranslation } from '../../utils/I18nContext';
import { PutBackGlyph } from './LibraryTagField';

interface ILibraryTagAlbumNameRowProps {
  row: IAlbumNamesRow;
  /** The album typed over the proposal, if any. */
  typed: string | undefined;
  isSkipped: boolean;
  onType: (album: string | undefined) => void;
  onSkip: (isSkipped: boolean) => void;
}

/**
 * One folder of "Name albums by their folder": its name with what was
 * taken out struck, the album its songs carry now struck, and the new one
 * lit in a box that can be typed over — green where the songs had none, the
 * accent where it replaces one, as everywhere in the editor.
 */
const LibraryTagAlbumNameRow = ({
  row,
  typed,
  isSkipped,
  onType,
  onSkip,
}: ILibraryTagAlbumNameRowProps) => {
  const { t } = useTranslation();
  const value = typed ?? row.name.album;
  const isBlank = value.trim() === '';
  let { now } = row;
  if (row.nowCount > 1) {
    now = t('library.tags.albumNames.nowMany', {
      album: row.now,
      count: row.nowCount - 1,
    });
  }
  // Green where the songs named nothing, or only a placeholder; the accent
  // where a name is replaced.
  const tone =
    row.now === '' || (row.nowCount === 1 && isPlaceholderName(row.now))
      ? 'is-added'
      : 'is-edited';
  return (
    <div
      className={`library-tags-names__row${isSkipped ? ' is-skipped' : ''}`}
      role="row"
    >
      <span className="library-tags-names__folder" role="cell">
        <span title={row.folder}>
          {row.name.pieces.map((piece, index) =>
            piece.isKept ? (
              // eslint-disable-next-line react/no-array-index-key -- the pieces of one name, in its order, never reordered
              <b key={index}>{piece.text}</b>
            ) : (
              // eslint-disable-next-line react/no-array-index-key -- see above
              <del key={index}>{piece.text}</del>
            ),
          )}
        </span>
        <small>{row.path}</small>
      </span>
      <span className="library-tags-names__now" role="cell" title={now}>
        {row.now === '' ? (
          <span>{t('library.tags.fix.empty')}</span>
        ) : (
          <del>{now}</del>
        )}
      </span>
      <span className="library-tags-names__arrow" aria-hidden="true">
        →
      </span>
      <span className="library-tags-names__next" role="cell">
        {isSkipped ? (
          <span className="library-tags-names__left">
            {t('library.tags.albumNames.left')}
          </span>
        ) : (
          <input
            className={`${tone}${typed === undefined ? '' : ' is-typed'}`}
            value={value}
            spellCheck={false}
            autoComplete="off"
            aria-label={t('library.tags.albumNames.col.next')}
            aria-invalid={isBlank}
            onChange={(event) => onType(event.target.value)}
          />
        )}
        {!isSkipped && row.name.isDoubtful && typed === undefined && (
          <small>{t('library.tags.albumNames.check')}</small>
        )}
      </span>
      <span className="library-tags-names__songs" role="cell">
        {row.songs}
      </span>
      <span role="cell">
        {isSkipped || typed !== undefined ? (
          <button
            type="button"
            className="library-tags__put-back"
            title={t('library.tags.albumNames.putBack')}
            aria-label={t('library.tags.albumNames.putBack')}
            onClick={() => {
              onSkip(false);
              onType(undefined);
            }}
          >
            <PutBackGlyph />
          </button>
        ) : (
          <button
            type="button"
            className="library-tags-names__leave"
            title={t('library.tags.albumNames.leave')}
            aria-label={t('library.tags.albumNames.leave')}
            onClick={() => onSkip(true)}
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" fill="none">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>
        )}
      </span>
    </div>
  );
};

export default LibraryTagAlbumNameRow;
