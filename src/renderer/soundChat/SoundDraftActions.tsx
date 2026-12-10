/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { ErrorDescription } from '../../common/errors';
import type { ISoundProfile } from '../../common/soundChat/soundChat';
import { findUserDspPreset } from '../dsp/userDspPresets';
import MenuIcon from '../icons/MenuIcon';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import {
  keepSoundPlaying,
  noteSoundSaved,
  setSoundHearing,
  useSoundChat,
} from './soundChatStore';
import {
  keepSoundDraft,
  playSoundBefore,
  playSoundDraft,
  soundBefore,
} from './soundSound';
import { keepSoundDraftFor, soundKeepTarget } from './soundKeep';

/** The record's own Keep, by its kind. */
export const KEEP_WORD = {
  song: 'soundChat.draft.keepSong',
  album: 'soundChat.draft.keepAlbum',
} as const;
export const KEEP_HINT = {
  song: 'soundChat.draft.keepSongHint',
  album: 'soundChat.draft.keepAlbumHint',
} as const;

/**
 * What the member does with the draft playing, themselves, without asking
 * the chat: hear it against the sound from before, keep it as a preset of
 * their own, or go back. Each is the same step the chat's tools take.
 */
export const useSoundDraftActions = () => {
  const layers = useFluidEqLayers();
  const { kept, hearing, savedAs: saved, savedFor, pins } = useSoundChat();
  // The record this conversation tunes, where it tunes one: Keep is then
  // for that record first, and as a preset beside it (`soundKeep.ts`).
  const target = soundKeepTarget(pins);
  const [working, setWorking] = useState(false);

  const run = (work: () => Promise<void>) => {
    setWorking(true);
    work()
      .catch((error: unknown) =>
        layers.setGlobalError(error as ErrorDescription),
      )
      .finally(() => setWorking(false));
  };

  return {
    kept,
    hearing,
    working,
    saved,
    savedFor,
    target,
    /** Kept as the pinned song's or album's own sound. */
    keepForRecord: () => {
      if (kept?.kind !== 'draft' || !target) {
        return;
      }
      run(async () => {
        const { name, keptFor } = await keepSoundDraftFor(
          target,
          kept.profile,
          kept.before,
          layers,
        );
        keepSoundPlaying(undefined);
        noteSoundSaved(name, keptFor);
      });
    },
    /** Before or Draft, heard at once; the draft stays the chat's draft. */
    hear: (side: 'draft' | 'before') => {
      if (kept?.kind !== 'draft' || side === hearing) {
        return;
      }
      // Said before the sound changes: what watches the sound reads it.
      setSoundHearing(side);
      run(async () => {
        if (side === 'draft') {
          await playSoundDraft(kept.profile, layers);
        } else {
          await playSoundBefore(kept.before, layers);
        }
      });
    },
    /** The sound from before the chat; the draft stays in the chat's versions. */
    bringBack: () => {
      if (!kept) {
        return;
      }
      setSoundHearing('before');
      run(async () => {
        await playSoundBefore(kept.before, layers);
        keepSoundPlaying({ kind: 'before', before: kept.before });
      });
    },
    /** An earlier draft, the chat's again: the sound from before stays the
     * one from before the chat's first draft. */
    playAgain: (profile: ISoundProfile) => {
      const before = kept?.before ?? soundBefore(layers);
      run(async () => {
        await playSoundDraft(profile, layers);
        keepSoundPlaying({ kind: 'draft', profile, before });
      });
    },
    keep: () => {
      if (kept?.kind !== 'draft') {
        return;
      }
      run(async () => {
        // A changed version of one of the member's own is kept under that
        // preset's name, numbered like any copy: "Boogie Disco (2)". Under
        // its draft's name it was "Boogie Disco (modified) (2)" the second
        // time (Ivan, 2026-12-09: "which is confusing").
        const own = kept.profile.tunedFrom
          ? findUserDspPreset(kept.profile.tunedFrom)
          : undefined;
        const preset = await keepSoundDraft(
          own?.name ?? kept.profile.name,
          kept.profile,
          layers,
        );
        keepSoundPlaying(undefined);
        noteSoundSaved(preset.name);
      });
    },
  };
};

/**
 * An earlier draft's own key: it is put on and is the chat's draft again,
 * with Before, Draft and Keep on its card, so the member goes from one
 * modification to another and keeps the one they like.
 */
export function SoundDraftAgain({ profile }: { profile: ISoundProfile }) {
  const { t } = useTranslation();
  const { working, playAgain } = useSoundDraftActions();
  return (
    <div className="sound-card__actions">
      <span className="sound-card__spring" />
      <button
        type="button"
        className="button small subtle"
        title={t('soundChat.draft.playThisHint')}
        disabled={working}
        onClick={() => playAgain(profile)}
      >
        <MenuIcon name="play" />
        {t('soundChat.draft.playThis')}
      </button>
    </div>
  );
}

/** Before / Draft, Bring back and Keep, on the card of the draft playing. */
export default function SoundDraftActions() {
  const { t } = useTranslation();
  const { hearing, working, hear, bringBack, keep, keepForRecord, target } =
    useSoundDraftActions();
  return (
    <div className="sound-card__actions">
      <div
        className="segmented"
        role="group"
        aria-label={t('soundChat.draft.compare')}
      >
        {(['before', 'draft'] as const).map((side) => (
          <button
            key={side}
            type="button"
            className={`segmented__option${hearing === side ? ' is-selected' : ''}`}
            aria-pressed={hearing === side}
            disabled={working}
            onClick={() => hear(side)}
          >
            {t(
              side === 'before'
                ? 'soundChat.draft.hearBefore'
                : 'soundChat.draft.hearDraft',
            )}
          </button>
        ))}
      </div>
      {/* One line: Bring back is its mark alone, named by its title, so
          Before, Draft and Keep fit beside it at the panel's width (Ivan,
          2026-12-09: "one line or so with icons"). */}
      <button
        type="button"
        className="button small subtle sound-card__mark"
        aria-label={t('studioChat.bringBack')}
        title={t('soundChat.draft.bringBackHint')}
        disabled={working}
        onClick={bringBack}
      >
        <MenuIcon name="reset" />
      </button>
      {target ? (
        <>
          {/* For the record first; as a preset is its mark alone here, and
              a worded key on the line over the chat. */}
          <button
            type="button"
            className="button small subtle sound-card__mark"
            aria-label={t('soundChat.draft.asPreset')}
            title={t('soundChat.draft.keepHint')}
            disabled={working}
            onClick={keep}
          >
            <MenuIcon name="duplicate" />
          </button>
          <button
            type="button"
            className="button small"
            title={t(KEEP_HINT[target.kind])}
            disabled={working}
            onClick={keepForRecord}
          >
            <MenuIcon name="save" />
            {t(KEEP_WORD[target.kind])}
          </button>
        </>
      ) : (
        <button
          type="button"
          className="button small"
          title={t('soundChat.draft.keepHint')}
          disabled={working}
          onClick={keep}
        >
          <MenuIcon name="save" />
          {t('soundChat.draft.keep')}
        </button>
      )}
    </div>
  );
}
