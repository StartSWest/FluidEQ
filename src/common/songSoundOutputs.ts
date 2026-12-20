/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { ISongSoundState } from './songSoundEvents';
import { TStep, close, lookupOpen, open, settleOwed } from './songSoundSteps';

/**
 * A switch of output, as a step of `reduceSongSound` (`songSoundRecorder.ts`):
 * a song's sound still lent on the output left is parked with it
 * (`ISongSoundParked`) — resumed when the window comes back to that output
 * while the same song plays, handed back there otherwise — and the song that
 * plays goes on with its own sound on the output reached, once that output's
 * has been read (`outputLanded`). Apart from `songSoundSteps.ts` for the line
 * ceiling.
 *
 * The song used to carry on there with nothing lent for the rest of its play,
 * so an album set to a preset lost it at every switch of output until its
 * next song (Ivan, 2026-12-11: "when switching outputs is not restoring the
 * current playing album or song preset").
 */
const deviceChanged = (state: ISongSoundState, deviceId: string): TStep => {
  if (deviceId === state.deviceId) {
    return [state, []];
  }
  if (state.deviceId === '') {
    // The window learning which output it starts on is not a switch: the song
    // playing at launch is the listener's like any other, and is looked up
    // now if it opened before the output was known.
    const known: ISongSoundState = { ...state, deviceId };
    return [known, lookupOpen(known)];
  }
  // Nothing handed back here: the new output brings its own Tone and EQ, and
  // the lent one never reached the old output's profile. Main keeps the old
  // output's state with its loan and puts both back when the window returns
  // there, so the loan is parked with it — left to nobody, it was never
  // handed back, the song's sound played on into every later song, and no
  // change reached the listener's own EQ again.
  const [closed, effects] = close(state, { nextSong: false, handBack: false });
  const { session, owed } = state;
  const held = session?.handBack ?? owed?.sound;
  const { [deviceId]: back, ...others } = {
    ...state.parked,
    ...(held
      ? {
          [state.deviceId]: {
            handBack: held,
            ...(session?.handBack ? { session } : {}),
          },
        }
      : {}),
  };
  const moved: ISongSoundState = {
    ...closed,
    deviceId,
    pending: undefined,
    owed: undefined,
    parked: others,
  };
  const { playing } = moved;
  // The same song, on an output whose sound the window has not read yet.
  const reopened = playing?.isPlaying
    ? { ...open(moved, playing.identity), awaitsOutput: true as const }
    : undefined;
  if (back) {
    const resumed = back.session;
    if (
      resumed &&
      playing?.isPlaying &&
      playing.identity.key === resumed.identity.key
    ) {
      // The same song still plays there: its sound and its loan go on.
      return [
        {
          ...moved,
          session: { ...resumed, phase: 'playing', suspendedSince: undefined },
        },
        [...effects, { kind: 'release' }],
      ];
    }
    // Its song is over. Where another plays, the hand-back waits for its
    // answer as it does between two songs, so an album going on there is not
    // heard giving its preset back and taking it again; where none does, the
    // listener's own goes back on at once.
    return reopened
      ? [
          { ...moved, owed: { sound: back.handBack }, session: reopened },
          [...effects, { kind: 'release' }],
        ]
      : [moved, [...effects, { kind: 'release' }, { kind: 'return' }]];
  }
  return [{ ...moved, session: reopened }, [...effects, { kind: 'release' }]];
};

/**
 * The output reached is read: the window's bands, Tone and rack are its own,
 * so the song that was playing through the switch is asked about there and a
 * sound it has is lent over them. Not before — what the window still heard
 * was the output left, with the song's own sound on it, which would have been
 * taken for the listener's own on this one.
 *
 * On an output opened only to be edited nothing plays: the song's sound stays
 * on the one it is heard through, and this one's edits are its listener's. It
 * is asked about if that output becomes the one playing.
 */
export const outputLanded = (
  state: ISongSoundState,
  deviceId: string,
  isPlayback: boolean,
): TStep => {
  const { session, owed } = state;
  if (!session?.awaitsOutput || deviceId !== state.deviceId) {
    return [state, []];
  }
  if (isPlayback && state.isOn) {
    // Playing or paused a moment by the switch itself, it is the same play.
    const { awaitsOutput, ...reached } = session;
    return [
      { ...state, session: reached },
      [{ kind: 'lookup', identity: session.identity }],
    ];
  }
  return owed ? settleOwed(state, owed) : [state, []];
};

export default deviceChanged;
