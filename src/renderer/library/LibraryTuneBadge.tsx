/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import {
  soundChatKeyOf,
  soundRecordOfPin,
} from '../../common/soundChat/soundChatKeys';
import { albumPinOf, tuneWithPin } from '../soundChat/soundChatOpen';
import SoundTuneMark, {
  TUNE_WORK_WORDS,
  useRecordTuneWork,
} from '../soundChat/SoundTuneMark';
import { useTranslation } from '../utils/I18nContext';

interface IAlbumOfBadge {
  /** The Library's album key. */
  key: string;
  title: string;
  artist: string;
}

/**
 * An album being tuned, said where the album is (Ivan, 2026-12-16: "it
 * needs to show and work parallel for different albums"): several albums
 * tune at once, each in its own tab of Tune with AI, and each says so on its
 * tile and its page. A press opens its tuning as it was left.
 */
const useAlbumTuning = (album: IAlbumOfBadge) => {
  const pin = albumPinOf(album);
  const work = useRecordTuneWork(soundChatKeyOf(soundRecordOfPin(pin)));
  return { pin, work };
};

/** On the album's tile: the mark in the cover's corner, over it. */
export function LibraryTuneCorner({ album }: { album: IAlbumOfBadge }) {
  const { t } = useTranslation();
  const { work } = useAlbumTuning(album);
  if (!work) {
    return null;
  }
  return (
    <span
      className="library-grid__badge--tune"
      title={`${t('soundChat.title')} · ${t(TUNE_WORK_WORDS[work])}`}
    >
      <SoundTuneMark work={work} />
    </span>
  );
}

/** On the album's page, beside what kind of record it is: a key to its tuning. */
export function LibraryTuneKind({ album }: { album: IAlbumOfBadge }) {
  const { t } = useTranslation();
  const { pin, work } = useAlbumTuning(album);
  if (!work) {
    return null;
  }
  return (
    <button
      type="button"
      className="library-hero__tune"
      onClick={() => tuneWithPin(pin, { again: false })}
    >
      <SoundTuneMark work={work} />
      <span>{t(TUNE_WORK_WORDS[work])}</span>
    </button>
  );
}
