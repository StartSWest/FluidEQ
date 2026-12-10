/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log/renderer';
import MenuIcon from '../icons/MenuIcon';
import {
  smartEqFor,
  smartSubjectOfAlbum,
  smartSubjectOfSong,
} from '../soundChat/smartEqOpen';
import { useTranslation } from '../utils/I18nContext';

/**
 * "Smart EQ" as a row of a Library menu, over Tune with AI's wherever that
 * one stands (Ivan, 2026-12-10: "we can add smart eq to those menus too"):
 * FluidEQ measures the song or the album and makes a whole preset for it by
 * its own rules, in its pane beside the DSP page (`smartEqOpen.ts`). The
 * word at the row's end says who does the work, which is all that tells it
 * from the row under it.
 */
const LibrarySmartRow = ({
  record,
  onClose,
}: {
  /** One song by its id, or an album. */
  record: string | { key: string; title: string; artist: string };
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      title={t('smartPreset.row.hint')}
      onClick={() => {
        onClose();
        if (typeof record !== 'string') {
          smartEqFor(smartSubjectOfAlbum(record));
          return;
        }
        // Read from the Library itself, for the name the pane shows.
        window.electron.ipcRenderer
          .queryLibrary({ type: 'tracks', ids: [record] })
          .then(([track]) => track && smartEqFor(smartSubjectOfSong(track)))
          .catch((error: unknown) =>
            log.error('The song could not be read for Smart EQ', error),
          );
      }}
    >
      <MenuIcon name="smart" className="library-list__menu-icon" />
      <span>{t('smartPreset.title')}</span>
      <span className="library-list__menu-key" aria-hidden="true">
        {t('smartPreset.row.key')}
      </span>
    </button>
  );
};

export default LibrarySmartRow;
