/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ISongIdentity } from './songIdentity';
import {
  ISongSound,
  TSavedSound,
  isWholeSound,
  sameSongSound,
  soundToPlay,
} from './songSound';
import {
  IAlbumSoundMatch,
  ILinkedSoundMatch,
  ISongSoundParts,
  ISongSoundState,
  TLinkedNote,
  TSongSoundEffect,
  TSongSoundOwner,
} from './songSoundEvents';
import { TStep, giveBack, lend, lendAsOwn, settleOwed } from './songSoundSteps';
import { withoutWorking, workingToPlay } from './songSoundWorking';

/**
 * The answer to a lookup — which saved sound a song plays, and what is said
 * about it — as a step of `reduceSongSound` (`songSoundRecorder.ts`). Apart
 * from the other steps (`songSoundSteps.ts`) for the line ceiling, and
 * because it is the one place the three candidates meet: the song's own
 * sound, its album's, and the one a linked computer sent with it.
 */

interface IChosen {
  saved: TSavedSound;
  owner: TSongSoundOwner;
}

/**
 * Which saved sound plays, by the switches: the song's own, then its
 * album's, then the linked computer's — under the switch a sound of its
 * kind kept here goes by, so Album sounds off takes away an album's sound
 * whichever computer it came from.
 */
const pick = (
  parts: ISongSoundParts,
  song: TSavedSound | undefined,
  album: IAlbumSoundMatch | undefined,
  linked: ILinkedSoundMatch | undefined,
): IChosen | undefined => {
  if (parts.songs && song) {
    return { saved: song, owner: 'song' };
  }
  if (parts.albums && album) {
    return { saved: album.sound, owner: 'album' };
  }
  if (linked && (linked.kind === 'song' ? parts.songs : parts.albums)) {
    return { saved: linked.sound, owner: 'linked' };
  }
  return undefined;
};

const noteOf = ({
  from,
  kind,
  albumTitle,
}: ILinkedSoundMatch): TLinkedNote => ({
  from,
  kind,
  ...(albumTitle === undefined ? {} : { albumTitle }),
});

/**
 * Says, once for each sound a linked computer sends, that the listener's
 * own plays over it (Ivan, 2026-12-09: "that pc has priority sure but it
 * needs to tell it and work"). On the notice the step already gives, or on
 * one of its own where the step gives none — the linked computer's sound
 * usually arrives a moment after the song does, by which time the
 * listener's own is playing and the step has nothing new to announce.
 */
const sayOwnWins = (
  [next, effects]: TStep,
  identity: ISongIdentity,
  chosen: IChosen,
  sound: ISongSound,
  linked: ILinkedSoundMatch,
  albumTitle: string | undefined,
): TStep => {
  const { session } = next;
  if (
    chosen.owner === 'linked' ||
    !session ||
    session.linkedNoted === linked.key
  ) {
    return [next, effects];
  }
  const linkedNote = noteOf(linked);
  const hasNotice = effects.some(({ kind }) => kind === 'notice');
  return [
    { ...next, session: { ...session, linkedNoted: linked.key } },
    hasNotice
      ? effects.map((effect) =>
          effect.kind === 'notice' ? { ...effect, linked: linkedNote } : effect,
        )
      : [
          ...effects,
          {
            kind: 'notice',
            identity,
            owner: chosen.owner,
            sound,
            ...(albumTitle === undefined ? {} : { albumTitle }),
            linked: linkedNote,
          },
        ],
  ];
};

/**
 * The answer to a lookup, for the song it was asked about. The hand-back held
 * over from the last song is settled here either way: replaced by this
 * song's own sound, lent over it, or put on (`settleOwed`).
 *
 * Asked again while the song plays (`reconsider`, a switch, the linked
 * computer's sound arriving or changing), it starts from the sound the song
 * borrowed from, never from the saved sound it plays now.
 */
const matched = (
  state: ISongSoundState,
  identity: ISongIdentity,
  song: TSavedSound | undefined,
  album: IAlbumSoundMatch | undefined,
  /** The answer to a pick made for this song or its album (`picked`). */
  isPick = false,
  linked: ILinkedSoundMatch | undefined = undefined,
): TStep => {
  const { session } = state;
  if (!session || identity.key !== session.identity.key) {
    return [state, []];
  }
  const { owed } = state;
  // What the song would play with if it had no sound of its own: what it
  // borrowed from, the listener's own sound owed to it, or what was last asked
  // for and has not landed, or what plays. Never what the last saved song
  // played or was changed to.
  const before = session.handBack ?? owed?.sound ?? state.pending ?? state.live;
  const chosen =
    state.isOn && !session.isLoaded
      ? pick(state.parts, song, album, linked)
      : undefined;
  // Nothing to hand back is nothing to lend against: the window has not heard
  // the sound yet, or it is one this memory does not cover.
  if (!chosen || !before) {
    if (session.handBack) {
      // It lost the sound it played: forgotten, a switch turned off, or the
      // linked computer no longer sends one.
      return giveBack(state, session, {});
    }
    if (!owed) {
      return [{ ...state, session: { ...session, owner: undefined } }, []];
    }
    const [settled, effects] = settleOwed(state, owed);
    return [
      {
        ...settled,
        session: {
          ...session,
          owner: undefined,
          baseline: owed.sound,
        },
      },
      effects,
    ];
  }
  // The saved sound, and what plays: the song's working version where the
  // listener changed it and kept neither, shown as changed over the saved
  // one. A pick replaces both, and a working version made over a saved
  // sound changed since is dropped with it.
  const saved = soundToPlay(chosen.saved, before);
  const { key } = session.identity;
  const working = isPick
    ? undefined
    : workingToPlay(state, key, saved, !isWholeSound(chosen.saved));
  const base = working ? state : withoutWorking(state, key);
  const sound = working?.sound ?? saved;
  let albumTitle: string | undefined;
  if (chosen.owner === 'album') {
    albumTitle = album?.title;
  } else if (chosen.owner === 'linked') {
    albumTitle = linked?.albumTitle;
  }
  const told = (step: TStep): TStep =>
    linked
      ? sayOwnWins(step, session.identity, chosen, sound, linked, albumTitle)
      : step;
  // A preset alone covers the preset, and the bands under it stay the
  // listener's — unless its working version changed them too.
  const isPresetOnly = !isWholeSound(chosen.saved) && !working?.isWhole;
  if (
    session.handBack &&
    session.owner === chosen.owner &&
    state.live &&
    !state.pending &&
    sameSongSound(state.live, sound)
  ) {
    // Asked again and the answer is what already plays — a saved EQ the song
    // follows, updated with what plays: that is the saved sound now. Nothing
    // to put on, and no notice for a sound that did not change.
    return told([{ ...base, session: { ...session, baseline: saved } }, []]);
  }
  if (
    !isPick &&
    session.handBack &&
    session.owner === chosen.owner &&
    session.baseline &&
    sameSongSound(session.baseline, saved)
  ) {
    // Asked again (`reconsider`: something else was saved while it plays) and
    // the answer is the sound it already holds: nothing to put on. Lending it
    // again would undo a change the listener made over it since, which stays
    // offered for Save changes. Never for a pick: the listener just chose
    // this sound for this song or its album, over the change (`picked`).
    return told([base, []]);
  }
  const cleared: ISongSoundState = { ...base, owed: undefined };
  const lentTo = (
    next: ISongSoundState,
    effects: TSongSoundEffect[],
  ): ISongSoundState => ({
    ...next,
    session: {
      ...session,
      owner: chosen.owner,
      baseline: saved,
      handBack: before,
      isPresetOnly,
      // Only an ask made here puts the saved sound on; one already playing
      // under the loan held is asked for by nothing.
      goingOn: effects.some(({ kind }) => kind === 'apply')
        ? next.pending
        : undefined,
    },
  });
  if (sameSongSound(before, sound)) {
    // The song's sound is the listener's own: it goes on as theirs is, lent
    // all the same (`lendAsOwn`), with nothing to announce.
    const [lent, effects] = lendAsOwn(cleared, before, isPresetOnly);
    return told([lentTo(lent, effects), effects]);
  }
  const [lent, effects] = lend(
    cleared,
    sound,
    session.handBack !== undefined || owed !== undefined,
    isPresetOnly,
  );
  const isNews =
    session.owner !== chosen.owner ||
    !session.baseline ||
    !sameSongSound(session.baseline, saved);
  return told([
    lentTo(lent, effects),
    isNews
      ? [
          ...effects,
          {
            kind: 'notice',
            identity: session.identity,
            owner: chosen.owner,
            sound,
            ...(albumTitle === undefined ? {} : { albumTitle }),
            ...(chosen.owner === 'linked' && linked
              ? { linked: noteOf(linked) }
              : {}),
          },
        ]
      : effects,
  ]);
};

export default matched;
