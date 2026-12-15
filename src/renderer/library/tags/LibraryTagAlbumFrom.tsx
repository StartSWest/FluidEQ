/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TAlbumFolderLevel } from '../../../common/library/folderNames';
import type { ITrackTagSheet } from '../../../common/library/tagFields';
import { useTranslation } from '../../utils/I18nContext';
import Dropdown from '../../widgets/Dropdown';
import { folderAlbumNames } from './tagFolderAlbum';
import { fieldValues, type ISetState } from './tagSetModel';

const TAGS = 'tags';

interface ILibraryTagAlbumFromProps {
  sheets: readonly ITrackTagSheet[];
  state: ISetState;
  /** Off until every song is read: a folder's album is told from all of
   * its songs' artists. */
  isDisabled: boolean;
  onLevel: (level: TAlbumFolderLevel | undefined) => void;
}

/**
 * "Album name": the albums the tags say, or the one each folder names
 * (Ivan, 2026-12-15: "a way so the user decides if to use the folder name
 * as album name … similar to what we are doing for file names"). The same
 * menu, in the same bar, as File names; what it proposes shows in the album
 * title, the new name lit and the old one struck, until Save or Discard.
 */
const LibraryTagAlbumFrom = ({
  sheets,
  state,
  isDisabled,
  onLevel,
}: ILibraryTagAlbumFromProps) => {
  const { t } = useTranslation();
  /** What a level names, for the menu: one album, several, or nothing. */
  const exampleOf = (level: TAlbumFolderLevel): string | undefined => {
    const names = [
      ...new Set(
        [...folderAlbumNames(sheets, level).values()].map((name) => name.album),
      ),
    ];
    if (names.length === 0) {
      return undefined;
    }
    return names.length === 1
      ? names[0]
      : t('library.tags.albumFrom.names', { count: names.length });
  };
  const tagValues = fieldValues(sheets, 'album');
  let tagExample = t('library.tags.fix.empty');
  if (tagValues.length > 1) {
    tagExample = t('library.tags.albumFrom.names', { count: tagValues.length });
  } else if ((tagValues[0]?.value ?? '') !== '') {
    tagExample = tagValues[0]?.value ?? '';
  }
  const folderExample = exampleOf('folder');
  const parentExample = exampleOf('parent');

  const option = (value: string, label: string, example: string) => ({
    value,
    label,
    display: (
      <span className="library-tags-files__option">
        <span>{label}</span>
        <small>{example}</small>
      </span>
    ),
  });

  const { albumFrom } = state;
  let status = '';
  if (albumFrom !== undefined) {
    const moving = sheets.filter((sheet) => {
      const after = albumFrom.albums.get(sheet.trackId);
      return after !== undefined && after !== (sheet.fields.album ?? '');
    });
    const folders = new Set(moving.map((sheet) => sheet.folder)).size;
    if (albumFrom.albums.size === 0) {
      status = t('library.tags.albumFrom.nothing');
    } else if (moving.length === 0) {
      status = t('library.tags.albumFrom.same');
    } else if (folders > 1) {
      status = t('library.tags.albumFrom.albums', { count: folders });
    } else {
      status =
        moving.length === 1
          ? t('library.tags.albumFrom.songsOne')
          : t('library.tags.albumFrom.songs', { count: moving.length });
    }
  }

  return (
    <div className="library-tags-files">
      <span className="library-tags-files__label">
        {t('library.tags.albumFrom.title')}
      </span>
      <Dropdown
        name={t('library.tags.albumFrom.title')}
        className="library-tags-files__pick"
        menuClassName="library-tags-files__menu"
        isDisabled={isDisabled}
        value={albumFrom?.level ?? TAGS}
        options={[
          option(TAGS, t('library.tags.albumFrom.tags'), tagExample),
          option(
            'folder',
            t('library.tags.albumFrom.folder'),
            folderExample ?? t('library.tags.albumFrom.none'),
          ),
          // The folder above only where it names something: under "Music"
          // it would be an option that does nothing.
          ...(parentExample === undefined
            ? []
            : [
                option(
                  'parent',
                  t('library.tags.albumFrom.parent'),
                  parentExample,
                ),
              ]),
        ]}
        handleChange={(value) =>
          onLevel(value === 'folder' || value === 'parent' ? value : undefined)
        }
      />
      {status !== '' && (
        <span
          className="library-tags-files__status"
          role="status"
          title={status}
        >
          {status}
        </span>
      )}
    </div>
  );
};

export default LibraryTagAlbumFrom;
