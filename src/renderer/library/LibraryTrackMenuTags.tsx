/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';

interface ILibraryTrackMenuTagsProps {
  trackIds: readonly string[];
  isOne: boolean;
  count: number;
  onEditTags: (trackIds: readonly string[]) => void;
  editTagsLabel?: string;
  onFixTags?: (trackIds: readonly string[]) => void;
  fixTagsLabel?: string;
  onChangeCover?: () => void;
  onNameAlbums?: () => void;
  onClose: () => void;
}

/**
 * The tags part of a song's, a record's or a folder's menu
 * (`LibraryTrackMenu`): edit them, fix them, change the cover, and for a
 * folder, name its albums after their folders.
 */
const LibraryTrackMenuTags = ({
  trackIds,
  isOne,
  count,
  onEditTags,
  editTagsLabel,
  onFixTags,
  fixTagsLabel,
  onChangeCover,
  onNameAlbums,
  onClose,
}: ILibraryTrackMenuTagsProps) => {
  const { t } = useTranslation();
  return (
    <>
      <div className="library-list__menu-rule" role="none" />
      <button
        type="button"
        onClick={() => {
          onEditTags(trackIds);
          onClose();
        }}
      >
        <MenuIcon name="pencil" className="library-list__menu-icon" />
        <span>
          {editTagsLabel ??
            (isOne
              ? t('library.tags.menu.edit')
              : t('library.tags.menu.editMany', { count }))}
        </span>
        <span className="library-list__menu-key" aria-hidden="true">
          {t('library.tags.menu.shortcut')}
        </span>
      </button>
      {onFixTags && (
        <button
          type="button"
          onClick={() => {
            onFixTags(trackIds);
            onClose();
          }}
        >
          <MenuIcon name="checkAll" className="library-list__menu-icon" />
          <span>{fixTagsLabel ?? t('library.tags.menu.fix')}</span>
          <span className="library-list__menu-key" aria-hidden="true">
            {t('library.tags.menu.fixShortcut')}
          </span>
        </button>
      )}
      {onNameAlbums && (
        <button
          type="button"
          onClick={() => {
            onNameAlbums();
            onClose();
          }}
        >
          <MenuIcon name="folder" className="library-list__menu-icon" />
          <span>{t('library.tags.albumNames.menu')}</span>
        </button>
      )}
      {onChangeCover && (
        <button
          type="button"
          onClick={() => {
            onChangeCover();
            onClose();
          }}
        >
          <MenuIcon name="image" className="library-list__menu-icon" />
          <span>{t('library.tags.menu.cover')}</span>
        </button>
      )}
    </>
  );
};

export default LibraryTrackMenuTags;
