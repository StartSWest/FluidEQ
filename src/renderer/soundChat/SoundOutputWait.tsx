/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from '../../common/i18n/en';
import type { TSoundPinKind } from '../../common/soundChat/soundPins';
import MenuIcon from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { useSoundDraftActions } from './SoundDraftActions';
import {
  cancelSoundMeasure,
  showSoundTuning,
  soundTabOf,
  useSoundChat,
} from './soundChatStore';
import soundTuningName from './soundTuningName';

/** How the tuning that has the output is named, by what it tunes. */
const WHAT: Partial<Record<TSoundPinKind, TranslationKey>> = {
  album: 'soundChat.output.whatAlbum',
  songs: 'soundChat.output.whatSongs',
  library: 'soundChat.output.whatSong',
  karaoke: 'soundChat.output.whatSong',
};

/**
 * Discard, for the draft another tuning has on the output: Bring back's own
 * step (`useSoundDraftActions`), which plays the sound from before and gives
 * the output back. Its own piece, drawn only while there is such a draft, so
 * the sound it needs is asked for only then.
 */
const SoundOutputDiscard = () => {
  const { t } = useTranslation();
  const { working, bringBack } = useSoundDraftActions();
  return (
    <button
      type="button"
      className="button small"
      title={t('soundChat.output.discardHint')}
      disabled={working}
      onClick={bringBack}
    >
      {t('soundChat.output.discard')}
    </button>
  );
};

/**
 * A tuning waiting for the output, said in its own pane (Ivan, 2026-12-16:
 * "it needs to tell and acquire the lock somehow so user has to wait"): who
 * has it and why, that it goes on by itself once it is free, a way to see
 * the one that has it, and Stop waiting. Main hands the output on as the
 * holder lets go (`outputLock.ts`); nothing here counts time.
 *
 * Held by another tuning's draft, it names that tuning by what it tunes and
 * lets the member discard the draft from here: Bring back's step, which
 * plays the sound from before and gives the output back, the draft staying
 * in its own tuning's chat. A folder's draft held the output while the same
 * album was tuned; the two tabs were named alike, Show it opened the
 * folder's old draft, and nothing here freed the output (Ivan, 2026-12-18:
 * "showing me that waiting, I don't understand why ... let's add a discard
 * there", "so users don't get confused").
 */
export default function SoundOutputWait({ chat }: { chat: string }) {
  const { t } = useTranslation();
  const { output, tabs, kept } = useSoundChat();
  const waiting = output.waiting.find(({ key }) => key === chat);
  if (!waiting) {
    return null;
  }
  const { holder } = waiting;
  const name = soundTuningName(holder.key, tabs, t);
  const tab = soundTabOf(holder.key);
  const canShow = tab !== undefined;
  const whatKey =
    (tab?.pin && WHAT[tab.pin.kind]) ?? 'soundChat.output.whatOther';
  const isDraft = holder.why === 'draft';
  // The draft on the output is the holder's: one draft plays at a time.
  const canDiscard = isDraft && kept?.kind === 'draft';
  return (
    <div className="sound-chat__progress sound-output-wait" role="status">
      <span className="sound-output-wait__words">
        <span className="sound-output-wait__mark" aria-hidden="true">
          <MenuIcon name="volume" />
        </span>
        <span>
          {isDraft
            ? t('soundChat.output.waitDraft', {
                what: t(whatKey, { name }),
              })
            : t('soundChat.output.waitListen', { name })}
        </span>
      </span>
      <span className="sound-output-wait__keys">
        {canDiscard && <SoundOutputDiscard />}
        {canShow && (
          <button
            type="button"
            className="button small subtle"
            onClick={() => showSoundTuning(holder.key)}
          >
            {t('soundChat.output.show')}
          </button>
        )}
        <button
          type="button"
          className="button small subtle"
          onClick={() => {
            cancelSoundMeasure(chat).catch(() => undefined);
          }}
        >
          {t('soundChat.output.stop')}
        </button>
      </span>
      <span className="sound-output-wait__bar" aria-hidden="true" />
      {/* The draft's sentence says it goes on by itself already. */}
      {!isDraft && <small>{t('soundChat.output.note')}</small>}
    </div>
  );
}
