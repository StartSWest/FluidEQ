/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { useState } from 'react';
import type { ErrorDescription } from '../../common/errors';
import {
  SOUND_DRAFT_ID,
  isSoundDraftChanged,
  type ISoundProfile,
} from '../../common/soundChat/soundChat';
import { resolveDspPresetCurve } from '../dsp/dspPresetCatalog';
import { useDspSettings } from '../dsp/store';
import { findUserDspPreset, putUserDspPresetAt } from '../dsp/userDspPresets';
import MenuIcon from '../icons/MenuIcon';
import { useFluidEqLayers } from '../utils/FluidEqContext';
import { useTranslation } from '../utils/I18nContext';
import {
  keepSoundPlaying,
  noteSoundSaved,
  setSoundKeepFor,
  setSoundHearing,
  soundTabOf,
  useSoundChat,
} from './soundChatStore';
import useRecordPlaying from './useRecordPlaying';
import { playsProfile } from './soundHeard';
import {
  heardCurve,
  keepSoundDraft,
  playSoundBefore,
  playSoundDraft,
  soundBefore,
} from './soundSound';
import { keepSoundDraftFor, soundKeepTarget } from './soundKeep';
import type { TSoundKeepFor } from './soundKeepFor';

/** The record's own Keep, by its kind: another player's song is a song. */
export const KEEP_WORD = {
  song: 'soundChat.draft.keepSong',
  played: 'soundChat.draft.keepSong',
  album: 'soundChat.draft.keepAlbum',
  songs: 'soundChat.draft.keepSongs',
} as const;
export const KEEP_HINT = {
  song: 'soundChat.draft.keepSongHint',
  played: 'soundChat.draft.keepSongHint',
  album: 'soundChat.draft.keepAlbumHint',
  songs: 'soundChat.draft.keepSongsHint',
} as const;

/**
 * What the member does with the draft playing, themselves, without asking
 * the chat: hear it against the sound from before, keep it as a preset of
 * their own, or go back. Each is the same step the chat's tools take.
 */
export const useSoundDraftActions = () => {
  const layers = useFluidEqLayers();
  const {
    kept,
    hearing,
    savedAs: saved,
    savedFor,
    savedPartOff,
    keepFor,
    pins,
    output,
    front,
  } = useSoundChat();
  // The tuning whose draft this is: the one holding the output with it.
  // None for a draft no tuning holds it for (Smart EQ's), the general one's.
  const draftKey =
    output.holder?.why === 'draft' ? output.holder.key : undefined;
  const draftPin = draftKey ? soundTabOf(draftKey)?.pin : undefined;
  // The record this conversation tunes, where it tunes one: Keep is then
  // for that record first, and as a preset beside it (`soundKeep.ts`).
  // What made the draft says which record it is for (Smart EQ's run); the
  // chat's own draft is for what the chat has pinned. Read from the pins
  // alone, Smart EQ's Keep kept a song's preset for whatever song the chat
  // happened to have pinned, and the song it was made for had nothing saved
  // (Ivan, 2026-12-10: "needs to really save it").
  // The draft's own tab says, where it has one: the box's pins are the
  // shown tab's, and Keep on another tab gave its album the draft.
  const target = keepFor ?? soundKeepTarget(draftPin ? [draftPin] : pins);
  const place = useRecordPlaying(target);
  // The pane is on the draft's own tuning, or the draft has no tab.
  const isDraftsTab = !draftPin || draftKey === front;
  const [working, setWorking] = useState(false);
  // The draft with the member's own changes on it: Keep keeps it as it is
  // heard, and the chat's own version plays again from its card.
  const rack = useDspSettings();
  const isYours = kept?.kind === 'draft' && isSoundDraftChanged(rack);
  const heardProfile = (profile: ISoundProfile): ISoundProfile => {
    if (!isYours) {
      return profile;
    }
    const { modifiedFrom: _from, ...settings } = rack;
    const curve = heardCurve(layers);
    const { curve: _was, ...rest } = profile;
    return { ...rest, settings, ...(curve ? { curve } : {}) };
  };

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
    savedPartOff,
    isYours,
    savedFor,
    target,
    /** The record the draft was made for, as what made it said. */
    keepFor,
    place,
    isDraftsTab,
    /** Kept as the pinned song's or album's own sound. */
    keepForRecord: () => {
      if (kept?.kind !== 'draft' || !target) {
        return;
      }
      run(async () => {
        const { name, keptFor, partOff } = await keepSoundDraftFor(
          target,
          heardProfile(kept.profile),
          kept.before,
          layers,
        );
        keepSoundPlaying(undefined);
        noteSoundSaved(name, keptFor, partOff);
      });
    },
    /** Before or Draft, heard at once; the draft stays the chat's draft. */
    hear: (side: 'draft' | 'before') => {
      if (kept?.kind !== 'draft' || side === hearing) {
        return;
      }
      // With the member's own changes on it, that is the draft Draft comes
      // back to: Before played the sound from before over them, and Draft
      // then played the chat's version, their tuning gone for a listen.
      if (isYours) {
        keepSoundPlaying({ ...kept, profile: heardProfile(kept.profile) });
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
    playAgain: (profile: ISoundProfile, madeFor?: TSoundKeepFor) => {
      const before = kept?.before ?? soundBefore(layers);
      run(async () => {
        await playSoundDraft(profile, layers);
        keepSoundPlaying({ kind: 'draft', profile, before });
        // Whose it is comes with the card it was played from: a draft of
        // the chat's is for the chat's pins, even after one of Smart EQ's.
        setSoundKeepFor(madeFor);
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
        // time (Ivan, 2026-12-09: "which is confusing"). One made for a
        // record is that record's, and is kept under its name.
        const own =
          kept.profile.tunedFrom && !kept.profile.madeFor
            ? findUserDspPreset(kept.profile.tunedFrom)
            : undefined;
        // The draft's entry is what Keep copies: with the member's hand
        // on it, their version goes into it first.
        const profile = heardProfile(kept.profile);
        if (isYours) {
          await putUserDspPresetAt(
            SOUND_DRAFT_ID,
            profile.name,
            profile.settings,
            profile.curve,
          );
        }
        const preset = await keepSoundDraft(
          own?.name ?? kept.profile.name,
          profile,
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
export function SoundDraftAgain({
  profile,
  madeFor,
}: {
  profile: ISoundProfile;
  /** The record it was made for; the chat's own are for its pins. */
  madeFor?: TSoundKeepFor;
}) {
  const { t } = useTranslation();
  const { working, playAgain } = useSoundDraftActions();
  const rack = useDspSettings();
  // Its sound already plays - kept for its record, or as a preset - so it
  // is said, not offered: the key read as if something would change.
  const isOn = playsProfile(
    rack,
    resolveDspPresetCurve(rack.presetId || (rack.modifiedFrom ?? '')),
    profile,
  );
  if (isOn) {
    return (
      <div className="sound-card__actions">
        <span className="sound-card__on" role="status">
          <MenuIcon name="check" />
          {t('soundChat.draft.onNow')}
        </span>
      </div>
    );
  }
  return (
    <div className="sound-card__actions">
      <span className="sound-card__spring" />
      <button
        type="button"
        className="button small subtle"
        title={t('soundChat.draft.playThisHint')}
        disabled={working}
        onClick={() => playAgain(profile, madeFor)}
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
  const { hearing, working, hear, keep, keepForRecord, target } =
    useSoundDraftActions();
  const isDraft = hearing === 'draft';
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
      {/* Keep is the draft's: while Before is the side being heard it waits,
          so nobody keeps what they are not listening to. Bring back stood
          here too as a mark, beside Before, and read as a second way to do
          the same thing (Ivan, 2026-12-10: "this is confusing"); it is on
          the line over the chat. */}
      {target ? (
        <>
          {/* For the record first; as a preset is its mark alone here, and
              a worded key on the line over the chat. */}
          <button
            type="button"
            className="button small subtle sound-card__mark"
            aria-label={t('soundChat.draft.asPreset')}
            title={t('soundChat.draft.keepHint')}
            disabled={working || !isDraft}
            onClick={keep}
          >
            <MenuIcon name="duplicate" />
          </button>
          <button
            type="button"
            className="button small"
            title={`${target.name}: ${t(KEEP_HINT[target.kind])}`}
            disabled={working || !isDraft}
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
          disabled={working || !isDraft}
          onClick={keep}
        >
          <MenuIcon name="save" />
          {t('soundChat.draft.keep')}
        </button>
      )}
    </div>
  );
}
