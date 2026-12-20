/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log/renderer';
import type { ISoundPin } from '../../common/soundChat/soundPins';
import type { ISoundSongSet } from '../../common/soundChat/soundSongSet';
import MenuIcon from '../icons/MenuIcon';
import { albumPinOf, songPinOf, tuneWithPin } from '../soundChat/soundChatOpen';
import { useTranslation } from '../utils/I18nContext';

/** One song by its id, an album, or a set of songs that is neither. */
type TRecord =
  | string
  | { key: string; title: string; artist: string }
  | { set: ISoundSongSet };

/**
 * The record as a pin: a song is read from the Library, for its name; a set
 * is kept by main under the id its pin carries (`soundSongSets.ts`).
 */
const pinOfRecord = async (record: TRecord): Promise<ISoundPin | undefined> => {
  if (typeof record !== 'string' && 'set' in record) {
    const id = await window.electron.ipcRenderer.soundSetPut?.(record.set);
    return id ? { kind: 'songs', name: record.set.name, id } : undefined;
  }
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
 * (`soundChatOpen.ts`). With "Use your own AI" on, the pane's request for
 * the member's own AI is written for the same record (`SoundAgentHowTo`).
 */
const LibraryTuneRow = ({
  record,
  onClose,
}: {
  /** One song by its id, an album, or a set of songs. */
  record: TRecord;
  onClose: () => void;
}) => {
  const { t } = useTranslation();
  return (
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
  );
};

export default LibraryTuneRow;
