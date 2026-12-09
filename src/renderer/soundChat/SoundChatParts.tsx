/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TranslationKey } from '../../common/i18n/en';
import MenuIcon, { type MenuIconName } from '../icons/MenuIcon';
import { useTranslation } from '../utils/I18nContext';
import { cancelSoundListening } from './SoundChatResponder';
import { cancelSoundMeasure, useSoundChat } from './soundChatStore';
import { useSoundDraftActions } from './SoundDraftActions';

/**
 * The line under the chat's head while a draft is kept: which of the two
 * the member is hearing, and Keep and Bring back where they never scroll
 * away. Gone before the first draft, after Keep, and after Bring back.
 */
export function SoundDraftLine() {
  const { t } = useTranslation();
  const { kept, hearing, working, saved, bringBack, keep } =
    useSoundDraftActions();
  if (kept?.kind !== 'draft') {
    return saved ? (
      <p className="sound-chat__draft is-kept" role="status">
        {t('soundChat.draft.kept', { name: saved })}
      </p>
    ) : null;
  }
  return (
    <div className="sound-chat__draft">
      <p className="sound-chat__draft-what">
        <span className="sound-chat__draft-lamp" aria-hidden="true" />
        <strong>
          {t(
            hearing === 'draft'
              ? 'soundChat.draft.playing'
              : 'soundChat.draft.before',
          )}
        </strong>
        <span className="sound-chat__draft-name">{kept.profile.name}</span>
      </p>
      <small>{t('soundChat.draft.note')}</small>
      <button
        type="button"
        className="button small subtle"
        title={t('soundChat.draft.bringBackHint')}
        disabled={working}
        onClick={bringBack}
      >
        {t('studioChat.bringBack')}
      </button>
      <button
        type="button"
        className="button small"
        title={t('soundChat.draft.keepHint')}
        disabled={working}
        onClick={keep}
      >
        {t('soundChat.draft.keep')}
      </button>
    </div>
  );
}

/** A song being measured, or the output being listened to: how far, and Cancel. */
/** What the listening line says: going on, or paused and asking. */
const LISTENING = {
  on: 'soundChat.progress.listening',
  silent: 'soundChat.progress.waitingSilent',
  other: 'soundChat.progress.waitingOther',
} as const;

export function SoundProgressLine() {
  const { t } = useTranslation();
  const { progress } = useSoundChat();
  if (!progress) {
    return null;
  }
  const share = Math.min(1, progress.done / Math.max(progress.total, 1));
  return (
    <div className="sound-chat__progress" role="status">
      <span className="sound-chat__progress-words">
        {progress.live
          ? t(LISTENING[progress.waiting ?? 'on'], {
              title: progress.title ?? '',
            })
          : t('soundChat.progress.measuring', { title: progress.title ?? '' })}
      </span>
      <button
        type="button"
        className="button small subtle"
        onClick={() => {
          if (progress.live) {
            cancelSoundListening();
          } else {
            cancelSoundMeasure().catch(() => undefined);
          }
        }}
      >
        {t('soundChat.progress.cancel')}
      </button>
      <span className="sound-chat__progress-bar" aria-hidden="true">
        <i style={{ width: `${Math.round(share * 100)}%` }} />
      </span>
      {!progress.live && <small>{t('soundChat.progress.note')}</small>}
    </div>
  );
}

const WAYS: readonly {
  icon: MenuIconName;
  title: TranslationKey;
  hint: TranslationKey;
  say: TranslationKey;
}[] = [
  {
    icon: 'song',
    title: 'soundChat.empty.song',
    hint: 'soundChat.empty.songHint',
    say: 'soundChat.empty.songSay',
  },
  {
    icon: 'artist',
    title: 'soundChat.empty.artist',
    hint: 'soundChat.empty.artistHint',
    say: 'soundChat.empty.artistSay',
  },
  {
    icon: 'genre',
    title: 'soundChat.empty.genre',
    hint: 'soundChat.empty.genreHint',
    say: 'soundChat.empty.genreSay',
  },
  {
    icon: 'waveform',
    title: 'soundChat.empty.live',
    hint: 'soundChat.empty.liveHint',
    say: 'soundChat.empty.liveSay',
  },
];

/** The chat before its first message: four ways to name a reference. */
export function SoundChatEmpty({ onPick }: { onPick: (say: string) => void }) {
  const { t } = useTranslation();
  return (
    <div className="sound-chat__empty">
      <h3>{t('soundChat.empty.title')}</h3>
      <p>{t('soundChat.empty.body')}</p>
      <ul>
        {WAYS.map((way) => (
          <li key={way.title}>
            <button type="button" onClick={() => onPick(t(way.say))}>
              <span className="sound-chat__way-mark" aria-hidden="true">
                <MenuIcon name={way.icon} />
              </span>
              <span>
                <strong>{t(way.title)}</strong>
                <small>{t(way.hint)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="sound-chat__fine">{t('soundChat.fine')}</p>
    </div>
  );
}
