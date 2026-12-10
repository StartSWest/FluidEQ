/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log/renderer';
import MenuIcon from '../icons/MenuIcon';
import { albumPinOf, songPinOf, tuneWithPin } from '../soundChat/soundChatOpen';
import { useTranslation } from '../utils/I18nContext';

/**
 * "Tune with AI" as a row of a Library menu: the right-click menu's first
 * level for one song or an album (Ivan, 2026-12-10: "yes put it on the
 * first level" - it stood a page down, under Sound, and he had to ask
 * where it was), and an album's own Album sound menu in its header. It
 * opens the chat beside the DSP page with the record pinned
 * (`soundChatOpen.ts`).
 */
const LibraryTuneRow = ({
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
      onClick={() => {
        onClose();
        if (typeof record !== 'string') {
          tuneWithPin(albumPinOf(record));
          return;
        }
        // Read from the Library itself, for the name the pin carries.
        window.electron.ipcRenderer
          .queryLibrary({ type: 'tracks', ids: [record] })
          .then(([track]) => track && tuneWithPin(songPinOf(track)))
          .catch((error: unknown) =>
            log.error('The song could not be read for Tune with AI', error),
          );
      }}
    >
      <MenuIcon name="sparkle" className="library-list__menu-icon" />
      <span>{t('soundChat.title')}</span>
    </button>
  );
};

export default LibraryTuneRow;
