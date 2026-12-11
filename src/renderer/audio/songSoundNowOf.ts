/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { ISongIdentity } from 'common/songIdentity';
import type { ISongSound } from 'common/songSound';
import { isSongSoundChanged } from 'common/songSoundChoices';
import type { TLinkedNote } from 'common/songSoundEvents';
import type {
  ISongSoundState,
  TSongSoundOwner,
} from 'common/songSoundRecorder';

/** What Auto EQ's panel says about the song that plays. */
export interface ISongSoundNow {
  identity?: ISongIdentity;
  isPlaying: boolean;
  /** Whose saved sound plays, or nothing for the listener's own. */
  owner?: TSongSoundOwner;
  /** The preset playing, as the picker names it (`songSoundOf`). */
  presetId?: string;
  /** The album whose sound plays, when it is its album's. */
  albumTitle?: string;
  /** "Save for this song" would file what plays now. */
  canSave: boolean;
  /**
   * The saved sound as it plays — the song's own or its album's — for the
   * panel's list of what it holds. Absent over the listener's own sound.
   */
  saved?: ISongSound;
  /** It plays a saved sound, changed since and not saved: Save changes and
   * Back to saved are offered. */
  isChanged: boolean;
  /** The saved EQ the saved sound playing follows, when it follows one. */
  eqId?: string;
  /** The linked computer whose sound plays (owner `linked`), and whose it
   * is over there. */
  linked?: TLinkedNote;
  /** The linked computer sent a sound too, and the listener's own plays
   * over it (owner `song` or `album`). */
  linkedOther?: TLinkedNote;
}

/** What the last lookup named beside the saved sounds, for its song. */
export interface ISongSoundLookupNames {
  /** The album named by the last lookup. */
  album?: { key: string; title: string };
  /** The saved EQs its answers follow: the song's own, and its album's. */
  eqs?: { key: string; song?: string; album?: string };
  /** The linked computer's sound weighed beside them. */
  linked?: { key: string; note: TLinkedNote };
}

const sameNote = (a?: TLinkedNote, b?: TLinkedNote): boolean =>
  a === b ||
  (a !== undefined &&
    b !== undefined &&
    a.from === b.from &&
    a.kind === b.kind &&
    a.albumTitle === b.albumTitle);

/**
 * What the panel shows, kept as the same object while nothing it says
 * changes, so the components that read it draw again only for news.
 */
export const songSoundNowOf = (
  state: ISongSoundState,
  isHeld: boolean,
  names: ISongSoundLookupNames,
  previous: ISongSoundNow,
): ISongSoundNow => {
  const { session, playing, live, pending } = state;
  const identity = session?.identity ?? playing?.identity;
  const owner = session?.owner;
  const canSave =
    !!session &&
    !session.isLoaded &&
    !session.awaitsOutput &&
    state.parts.songs &&
    !isHeld &&
    !pending &&
    live !== undefined;
  const isPlaying = playing?.isPlaying ?? false;
  const presetId = live?.presetId;
  const albumTitle =
    owner === 'album' && names.album?.key === identity?.key
      ? names.album?.title
      : undefined;
  const saved = owner ? session?.baseline : undefined;
  const isChanged = isSongSoundChanged(state) && !isHeld;
  const eqId =
    (owner === 'song' || owner === 'album') && names.eqs?.key === identity?.key
      ? names.eqs?.[owner]
      : undefined;
  const note =
    names.linked && names.linked.key === identity?.key
      ? names.linked.note
      : undefined;
  const linked = owner === 'linked' ? note : undefined;
  const linkedOther = owner === 'song' || owner === 'album' ? note : undefined;
  return previous.identity?.key === identity?.key &&
    previous.owner === owner &&
    previous.canSave === canSave &&
    previous.isPlaying === isPlaying &&
    previous.presetId === presetId &&
    previous.albumTitle === albumTitle &&
    previous.saved === saved &&
    previous.isChanged === isChanged &&
    previous.eqId === eqId &&
    sameNote(previous.linked, linked) &&
    sameNote(previous.linkedOther, linkedOther)
    ? previous
    : {
        ...(identity ? { identity } : {}),
        ...(owner ? { owner } : {}),
        ...(presetId === undefined ? {} : { presetId }),
        ...(albumTitle === undefined ? {} : { albumTitle }),
        ...(saved ? { saved } : {}),
        ...(eqId === undefined ? {} : { eqId }),
        ...(linked ? { linked } : {}),
        ...(linkedOther ? { linkedOther } : {}),
        canSave,
        isPlaying,
        isChanged,
      };
};
