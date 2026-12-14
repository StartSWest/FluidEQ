/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IDspSettings } from 'common/dsp/chain';
import type { IOutputEditor } from 'common/outputSettings';
import type { ISongIdentity } from 'common/songIdentity';
import {
  type ISongSound,
  type TSavedSound,
  isWholeSound,
} from 'common/songSound';
import type { ISongSoundMatch } from 'common/songSoundMemory';
import type {
  ILinkedSoundMatch,
  TSongSoundEvent,
} from 'common/songSoundRecorder';
import type { TRackStep } from '../dsp/rackSteps';
import {
  applyDspSettings,
  dspEditAfter,
  endDspLoan,
  isDspLent,
  lendDspSettings,
  persistDspSettings,
  readDspSettings,
} from '../dsp/store';
import {
  resolveDspPreset,
  resolveDspPresetCurve,
} from '../dsp/dspPresetCatalog';
import { type ISongSoundLending, applySongSound } from '../utils/songSoundApi';
import { noteUsedPresets } from '../dsp/lastUsedPresets';
import songSoundOf from './songSoundOf';
import { rackModifiedFrom } from '../../common/dsp/rackEdited';
import { isSoundDraftId } from '../../common/soundChat/soundChat';
import { soundDraftOrigin } from '../soundChat/soundChatStore';

/**
 * Putting a song's sound on — main's bands, Tone and curve, and the window's
 * rack — and reading a lookup's answer as a sound the window can play, for
 * the session that decides when (`songSoundSession.ts`), which hands in what
 * it owns.
 */
export interface ISongSoundPutOnHost {
  /** The editor a request was made for is still the one being edited. */
  isCurrent: (target: IOutputEditor) => boolean;
  /** Equalizer APO is the engine: the rack is held off under it. */
  isApo: () => boolean;
  /** The window reads main's state again once a sound landed. */
  refresh: () => Promise<void>;
}

/**
 * A saved sound whose preset is gone (a saved chain deleted since): a whole
 * one lends its Tone and bands over this rack, and a preset alone is no sound
 * at all.
 */
const playable = (
  sound: TSavedSound | undefined,
  live: ISongSound | undefined,
): TSavedSound | undefined => {
  if (!sound || resolveDspPreset(sound.presetId, readDspSettings())) {
    return sound;
  }
  if (!isWholeSound(sound) || !live) {
    return undefined;
  }
  return { ...sound, presetId: live.presetId };
};

/** A lookup's answer for the song it was asked about, as the reducer hears it. */
export const matchedEvent = (
  identity: ISongIdentity,
  match: ISongSoundMatch,
  live: ISongSound | undefined,
  isPick = false,
  /** What the linked computer the song arrives from sent with it. */
  linked: ILinkedSoundMatch | undefined = undefined,
): TSongSoundEvent => {
  const song = playable(match.song, live);
  const albumSound = playable(match.album?.sound, live);
  // Its chain was lent before anything asks for it (`linkedPresets.ts`); a
  // factory chain this FluidEQ does not have is gone like a deleted one.
  const linkedSound = playable(linked?.sound, live);
  return {
    kind: 'matched',
    identity,
    ...(song ? { song } : {}),
    ...(albumSound && match.album
      ? { album: { sound: albumSound, title: match.album.title } }
      : {}),
    ...(isPick ? { isPick } : {}),
    ...(linked && linkedSound
      ? { linked: { ...linked, sound: linkedSound } }
      : {}),
  };
};

/**
 * The rack playing, when the song's sound asks for the very preset it already
 * is: lent on as it plays, edits included, rather than loaded again from the
 * preset (Ivan, 2026-12-09: "as long as is the preset even if modified the
 * next song ... should keep same modified version playing on instead of
 * resetting to root one"). Every next song of an album set to Disco used to
 * load Disco afresh, because a preset alone is always asked for (`lend` in
 * `songSoundSteps.ts`) and putting a preset on always resolved it from its
 * definition, so "Disco (custom)" went back to Disco at each track.
 *
 * Only while lent: a hand-back still puts the listener's own rack back
 * exactly as it was borrowed, so an edit made under a song's preset never
 * reaches their own (2026-11-26). Only for a rack that plays: under Equalizer
 * APO it is held off and the preset is its curve, which is not edited here.
 */
export const playingPresetKept = (
  sound: ISongSound,
  isLent: boolean,
  playing: IDspSettings,
  /**
   * The preset the rack playing is a changed version of, where it no longer
   * carries that preset's id: a rack changed by hand (`rackModifiedFrom`),
   * or Tune with AI's draft of it, which plays under an id of its own.
   * Without it the next song of an album set to Boogie Disco put Boogie
   * Disco back over "Boogie Disco (modified)" (Ivan, 2026-12-09: "when the
   * new song is playing it restores the original preset needs to keep same
   * modified version").
   */
  origin: string | undefined = undefined,
): IDspSettings | undefined =>
  isLent &&
  playing.enabled &&
  sound.presetId !== 'none' &&
  (playing.presetId === sound.presetId || origin === sound.presetId)
    ? playing
    : undefined;

/** What the rack playing is a changed version of, if it is one. */
const originOf = (playing: IDspSettings): string | undefined =>
  isSoundDraftId(playing.presetId)
    ? soundDraftOrigin()
    : rackModifiedFrom(playing);

/**
 * A hand-back restores the exact borrowed rack, including manual changes,
 * rather than preset defaults. Main restores the matching curve. Other sounds
 * follow the picker, with the rack held off under Equalizer APO; a preset
 * that already plays stays as it plays (`playingPresetKept`).
 */
export const putSongSoundOn = async (
  sound: ISongSound,
  isLent: boolean,
  target: IOutputEditor,
  { isCurrent, isApo, refresh }: ISongSoundPutOnHost,
  /** Lent as the listener's own (`lendAsOwn`: theirs back exactly as they
   * left it, rack included), or covering a preset alone. */
  lending: ISongSoundLending = {},
): Promise<ISongSound | undefined> => {
  const playing = readDspSettings();
  const keptRack = playingPresetKept(sound, isLent, playing, originOf(playing));
  // Each branch's rack goes to main with the song's curve, worked out from
  // the very store steps it takes after the answer (`dspEditAfter`), so the
  // two reach the engine in one write.
  if (lending.asOwn) {
    const landed = await applySongSound(
      sound,
      true,
      undefined,
      target,
      lending,
      dspEditAfter(
        { kind: 'endLoan', restore: true },
        { kind: 'lend', settings: keptRack },
      ),
    );
    if (!isCurrent(target)) {
      return undefined;
    }
    endDspLoan(true);
    lendDspSettings(keptRack ?? readDspSettings());
    await refresh();
    return isCurrent(target)
      ? songSoundOf(landed, readDspSettings())
      : undefined;
  }
  const isRestoring = !isLent && isDspLent();
  let rack: IDspSettings | undefined;
  if (!isRestoring) {
    rack = keptRack ?? resolveDspPreset(sound.presetId, playing);
  }
  // None, or a preset with no curve, takes a preset's curve away (`null`); a
  // hand-back main puts back from its loan, or a preset nobody can name,
  // leaves the voicing alone (`undefined`).
  // A draft kept playing keeps its own curve too: its tone is half of it.
  const curveOf =
    keptRack && isSoundDraftId(keptRack.presetId)
      ? keptRack.presetId
      : sound.presetId;
  const curve = rack ? (resolveDspPresetCurve(curveOf) ?? null) : undefined;
  const next =
    rack && isApo() && sound.presetId !== 'none'
      ? { ...rack, enabled: false, gameMode: false }
      : rack;
  let step: TRackStep | undefined;
  if (isRestoring) {
    step = { kind: 'endLoan', restore: true };
  } else if (next) {
    step = isLent
      ? { kind: 'lend', settings: next }
      : { kind: 'apply', settings: next };
  }
  const landed = await applySongSound(
    sound,
    isLent,
    curve,
    target,
    isLent && lending.presetOnly ? { presetOnly: true } : {},
    step ? dspEditAfter(step) : undefined,
  );
  if (!isCurrent(target)) {
    return undefined;
  }
  if (isRestoring) {
    endDspLoan(true);
  } else if (next) {
    if (isLent) {
      lendDspSettings(next);
      // Among the last used, to be put back on by hand later.
      noteUsedPresets([sound.presetId]);
    } else {
      applyDspSettings(next);
      persistDspSettings();
    }
  }
  await refresh();
  return isCurrent(target) ? songSoundOf(landed, readDspSettings()) : undefined;
};
