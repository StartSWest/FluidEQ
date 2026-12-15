/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log/renderer';
import type { ISoundPin } from '../../common/soundChat/soundPins';
import MenuIcon from '../icons/MenuIcon';
import { SoundAgentCopyRow } from '../soundChat/SoundAgentCopy';
import { albumPinOf, songPinOf, tuneWithPin } from '../soundChat/soundChatOpen';
import { useTranslation } from '../utils/I18nContext';

type TRecord = string | { key: string; title: string; artist: string };

/** The record as a pin: a song is read from the Library, for its name. */
const pinOfRecord = async (record: TRecord): Promise<ISoundPin | undefined> => {
  if (typeof record !== 'string') {
    return albumPinOf(record);
  }
  const [track] = await window.electron.ipcRenderer.queryLibrary({
    type: 'tracks',
    ids: [record],
  });
  return track ? songPinOf(track) : undefined;
};

/**
 * "Tune with AI" as a row of a Library menu: the right-click menu's first
 * level for one song or an album (Ivan, 2026-12-10: "yes put it on the
 * first level" - it stood a page down, under Sound, and he had to ask
 * where it was), and an album's own Album sound menu in its header. It
 * opens the chat beside the DSP page with the record pinned
 * (`soundChatOpen.ts`). Under it, while "Use your own AI" is on, "Copy for
 * your AI" gives the same request for an AI of the member's own
 * (`SoundAgentCopy.tsx`).
 */
const LibraryTuneRow = ({
  record,
  onClose,
}: {
  /** One song by its id, or an album. */
  record: TRecord;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  return (
    <>
      <button
        type="button"
        onClick={() => {
          onClose();
          pinOfRecord(record)
            .then((pin) => pin && tuneWithPin(pin))
            .catch((error: unknown) =>
              log.error('The song could not be read for Tune with AI', error),
            );
        }}
      >
        <MenuIcon name="sparkle" className="library-list__menu-icon" />
        <span>{t('soundChat.title')}</span>
      </button>
      <SoundAgentCopyRow pinOf={() => pinOfRecord(record)} />
    </>
  );
};

export default LibraryTuneRow;
