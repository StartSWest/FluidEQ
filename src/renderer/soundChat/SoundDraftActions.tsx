/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { ErrorDescription } from '../../common/errors';
import type { ISoundProfile } from '../../common/soundChat/soundChat';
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

/**
 * What the member does with the draft playing, themselves, without asking
 * the chat: hear it against the sound from before, keep it as a preset of
 * their own, or go back. Each is the same step the chat's tools take.
 */
export const useSoundDraftActions = () => {
  const layers = useFluidEqLayers();
  const { kept, hearing, savedAs: saved } = useSoundChat();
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
        const preset = await keepSoundDraft(
          kept.profile.name,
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
        {t('soundChat.draft.playThis')}
      </button>
    </div>
  );
}

/** Before / Draft, Bring back and Keep, on the card of the draft playing. */
export default function SoundDraftActions() {
  const { t } = useTranslation();
  const { hearing, working, hear, bringBack, keep } = useSoundDraftActions();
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
      <span className="sound-card__spring" />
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
