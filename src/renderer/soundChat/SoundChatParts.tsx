/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import log from 'electron-log/renderer';
import MenuIcon from '../icons/MenuIcon';
import {
  requestLibraryPlay,
  useCanRequestLibraryPlay,
} from '../library/player/libraryPlayRequests';
import { useTranslation } from '../utils/I18nContext';
import {
  SOUND_PIN_KINDS,
  type TPickedPinKind,
} from '../../common/soundChat/soundPins';
import { SOUND_PIN_KIND_ROWS } from './soundPinKinds';
import { cancelSoundListening } from './SoundChatResponder';
import { useSoundProgress } from './soundProgressStore';
import { songsOfKept, type TSoundKeepFor } from './soundKeepFor';
import { cancelSoundMeasure, dismissSoundPartOff } from './soundChatStore';
import {
  readSongSoundParts,
  setSongSoundParts,
} from '../audio/songSoundSession';
import {
  KEEP_HINT,
  KEEP_WORD,
  useSoundDraftActions,
} from './SoundDraftActions';
import useRecordPlaying from './useRecordPlaying';

/** What the line says once kept, by where it was kept. */
/** What plays meanwhile, by the kind of record the draft was kept for. */
const ELSEWHERE_WORD = {
  song: 'soundChat.draft.keptElsewhereSong',
  album: 'soundChat.draft.keptElsewhereAlbum',
  songs: 'soundChat.draft.keptElsewhereSongs',
} as const;

const KEPT_WORD = {
  preset: 'soundChat.draft.kept',
  song: 'soundChat.draft.keptSong',
  played: 'soundChat.draft.keptSong',
  album: 'soundChat.draft.keptAlbum',
  songs: 'soundChat.draft.keptSongs',
} as const;

/**
 * The record a draft was kept for, played from here while something else
 * plays: kept for an album nothing of which is playing, the member's own
 * sound came back and nothing on screen or in the air said it had worked
 * (Ivan, 2026-12-11: "nothing happens").
 */
function SoundKeptPlay({ record }: { record: TSoundKeepFor }) {
  const { t } = useTranslation();
  // The player answers from its own tree, so the key works on any page the
  // chat is open on, the DSP page included (`libraryPlayRequests.ts`).
  const canPlay = useCanRequestLibraryPlay();
  const isOn = useRecordPlaying(record) === 'here';
  // Another player's song is played there, not from here.
  if (record.kind === 'played' || isOn) {
    return null;
  }
  return (
    <>
      <span className="sound-chat__draft-meanwhile">
        {t(ELSEWHERE_WORD[record.kind])}
      </span>
      {canPlay && <SoundKeptPlayKey record={record} />}
    </>
  );
}

/** Plays the record a draft was kept for, from its first song. */
function SoundKeptPlayKey({ record }: { record: TSoundKeepFor }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className="button small"
      onClick={() => {
        songsOfKept(record)
          .then((ids) => {
            requestLibraryPlay(ids);
            return undefined;
          })
          .catch((error: unknown) =>
            log.error('What a draft was kept for could not be played', error),
          );
      }}
    >
      <MenuIcon name="play" />
      {t('library.play')}
    </button>
  );
}

/**
 * The line under the chat's head while a draft is kept: which of the two
 * the member is hearing, and Keep and Bring back where they never scroll
 * away. Gone before the first draft, after Keep, and after Bring back.
 */
export function SoundDraftLine() {
  const { t } = useTranslation();
  const {
    kept,
    hearing,
    working,
    saved,
    savedPartOff,
    isYours,
    savedFor,
    target,
    place,
    isDraftsTab,
    bringBack,
    keep,
    keepForRecord,
  } = useSoundDraftActions();
  if (kept?.kind !== 'draft') {
    if (!saved) {
      return null;
    }
    const keptLine = (
      <p className="sound-chat__draft is-kept" role="status">
        {t(KEPT_WORD[savedFor?.kind ?? 'preset'], { name: saved })}
        {savedFor && !savedPartOff && <SoundKeptPlay record={savedFor} />}
      </p>
    );
    if (!savedPartOff) {
      return keptLine;
    }
    // Kept, and its part of Auto EQ is off: said and offered, as the
    // Library's sound menu offers it, never switched for the member.
    const isAlbums = savedPartOff === 'albums';
    return (
      <>
        {keptLine}
        <div className="sound-chat__draft is-off" role="group">
          <small>
            {t(isAlbums ? 'library.sound.albumsOff' : 'library.sound.songsOff')}
          </small>
          <div className="sound-chat__draft-keys">
            <button
              type="button"
              className="button small subtle"
              onClick={dismissSoundPartOff}
            >
              {t('output.notNow')}
            </button>
            <button
              type="button"
              className="button small sound-chat__draft-keep"
              onClick={() => {
                setSongSoundParts({
                  ...readSongSoundParts(),
                  [savedPartOff]: true,
                });
                dismissSoundPartOff();
              }}
            >
              <MenuIcon name="power" />
              {t(
                isAlbums
                  ? 'library.sound.turnOnAlbums'
                  : 'library.sound.turnOnSongs',
              )}
            </button>
          </div>
        </div>
      </>
    );
  }
  // What plays is said only where it is so: the draft wherever it plays,
  // the sound from before while the draft's record plays. Another record
  // playing its own sound was announced as "Hearing your sound from before"
  // with the other album's name (Ivan, 2026-12-19: "solo muéstralo cuando
  // esté en ese álbum"). Then the draft waits, unsaved, on its own tab.
  const isAway = place === 'away';
  if (hearing === 'other' || (hearing === 'before' && isAway)) {
    return isAway && !isDraftsTab ? null : (
      <SoundDraftUnsaved name={kept.profile.name} />
    );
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
      <small>
        {t(isYours ? 'soundChat.draft.yours' : 'soundChat.draft.note')}
      </small>
      {/* One row of keys, each with its mark: the two quiet ones first, and
          the one the line recommends filling what is left of the row - or a
          row of its own where the words are long (Ivan, 2026-12-10:
          "improve this ui and add icons"). */}
      <div className="sound-chat__draft-keys">
        <button
          type="button"
          className="button small subtle"
          title={t('soundChat.draft.bringBackHint')}
          disabled={working}
          onClick={bringBack}
        >
          <MenuIcon name="reset" />
          {t('studioChat.bringBack')}
        </button>
        {target && (
          <button
            type="button"
            className="button small subtle"
            title={t('soundChat.draft.keepHint')}
            disabled={working || hearing !== 'draft'}
            onClick={keep}
          >
            <MenuIcon name="duplicate" />
            {t('soundChat.draft.asPreset')}
          </button>
        )}
        <button
          type="button"
          className="button small sound-chat__draft-keep"
          title={
            target
              ? `${target.name}: ${t(KEEP_HINT[target.kind])}`
              : t('soundChat.draft.keepHint')
          }
          disabled={working || hearing !== 'draft'}
          onClick={target ? keepForRecord : keep}
        >
          <MenuIcon name="save" />
          {t(target ? KEEP_WORD[target.kind] : 'soundChat.draft.keep')}
        </button>
      </div>
    </div>
  );
}

/**
 * A draft kept and not playing: another sound took its place, and it is not
 * saved. Said as that, with a key to hear it again and its Keep, which
 * saves it without putting it on (`keepSoundDraftFor`).
 */
function SoundDraftUnsaved({ name }: { name: string }) {
  const { t } = useTranslation();
  const { kept, working, target, keepFor, keep, keepForRecord, playAgain } =
    useSoundDraftActions();
  if (kept?.kind !== 'draft') {
    return null;
  }
  return (
    <div className="sound-chat__draft is-unsaved">
      <p className="sound-chat__draft-what">
        <span className="sound-chat__draft-lamp" aria-hidden="true" />
        <strong>{t('soundChat.draft.unsaved')}</strong>
        <span className="sound-chat__draft-name">{name}</span>
      </p>
      <small>{t('soundChat.draft.unsavedNote')}</small>
      <div className="sound-chat__draft-keys">
        <button
          type="button"
          className="button small subtle"
          title={t('soundChat.draft.playThisHint')}
          disabled={working}
          onClick={() => playAgain(kept.profile, keepFor)}
        >
          <MenuIcon name="play" />
          {t('soundChat.draft.hearAgain')}
        </button>
        <button
          type="button"
          className="button small sound-chat__draft-keep"
          title={
            target
              ? `${target.name}: ${t(KEEP_HINT[target.kind])}`
              : t('soundChat.draft.keepHint')
          }
          disabled={working}
          onClick={target ? keepForRecord : keep}
        >
          <MenuIcon name="save" />
          {t(target ? KEEP_WORD[target.kind] : 'soundChat.draft.keep')}
        </button>
      </div>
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

export function SoundProgressLine({ chat }: { chat: string }) {
  const { t } = useTranslation();
  const progress = useSoundProgress(chat);
  if (!progress) {
    return null;
  }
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
            cancelSoundMeasure(chat).catch(() => undefined);
          }
        }}
      >
        {t('soundChat.progress.cancel')}
      </button>
      <span className="sound-chat__progress-bar" aria-hidden="true">
        <i style={{ width: `${progress.percent}%` }} />
      </span>
      {!progress.live && <small>{t('soundChat.progress.note')}</small>}
    </div>
  );
}

/**
 * The chat before its first message: every kind of reference, the very ones
 * the pin list holds, each opening that list on its kind (Ivan, 2026-12-09:
 * "complete the options on top to match the card below"). It was four ways
 * of its own that wrote a sentence into the box, while the list under it
 * offered seven others.
 */
export function SoundChatEmpty({
  onKind,
}: {
  onKind: (kind: TPickedPinKind) => void;
}) {
  const { t } = useTranslation();
  return (
    <div className="sound-chat__empty">
      <h3>{t('soundChat.empty.title')}</h3>
      <p>{t('soundChat.empty.body')}</p>
      <ul>
        {SOUND_PIN_KINDS.map((kind) => (
          <li key={kind}>
            <button type="button" onClick={() => onKind(kind)}>
              <span className="sound-chat__way-mark" aria-hidden="true">
                <MenuIcon name={SOUND_PIN_KIND_ROWS[kind].icon} />
              </span>
              <span>
                <strong>{t(SOUND_PIN_KIND_ROWS[kind].label)}</strong>
                <small>{t(SOUND_PIN_KIND_ROWS[kind].hint)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="sound-chat__fine">{t('soundChat.fine')}</p>
    </div>
  );
}
