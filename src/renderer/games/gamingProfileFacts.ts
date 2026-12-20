/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What a ready-made Gaming profile does, for its card on the profiles page
 * (Ivan, 2026-11-04: "improve gaming profiles page and those cards"): its
 * game curve, how far each part of the Game filter reaches, the gaming chain
 * under it and what it does to the Room. Forty-two cards said the same three
 * things — a controller, "No game starts from it yet", Use — and nothing a
 * reader could choose between them by.
 *
 * Every number is the filter's own (`footsteps.ts`): a dial times its stage's
 * reach, the dB a listener would see on the Game filter's page.
 */

import {
  environmentDb,
  FOOTSTEPS_MAX_LIFT_DB,
  VOICES_MAX_LIFT_DB,
} from '../../common/dsp/footsteps';
import { searchMatcher } from '../../common/searchText';
import {
  IFootstepsPreset,
  isGameRoom,
} from '../../common/dsp/footstepsPresets';
import {
  gameCurveForProfile,
  gameCurveOfVoicing,
  IGameCurve,
  type TGameCurveId,
} from '../../common/dsp/gameCurves';
import type { ISharedGamingProfile } from '../../common/gamingShare/gamingShareCode';
import { roomPresetOf } from '../../common/dsp/roomPresets';
import {
  gamingProfileRef,
  IYoursSoundSummary,
  readyGamingChain,
} from '../../common/gaming';
import type { IDspSettings } from '../../common/dsp/chain';
import type { Translate } from '../../common/i18n';
import { rackStageNames } from '../eq/ownPresets/share/presetShareText';
import type { TranslationKey } from '../../common/i18n/en';

/** The picture a card wears: the kind of game, never the same controller. */
export type TGamingProfileGlyph =
  | 'competitive'
  | 'battle'
  | 'tactical'
  | 'story'
  | 'room'
  | 'topDown'
  | 'worlds'
  | 'speed'
  | 'impact'
  | 'yours';

const KIND_GLYPHS: Record<string, TGamingProfileGlyph> = {
  competitive: 'competitive',
  battleRoyale: 'battle',
  tactical: 'tactical',
  story: 'story',
  immersive: 'room',
  topDown: 'topDown',
  worlds: 'worlds',
  speed: 'speed',
  impact: 'impact',
};

const GROUP_GLYPHS: Record<string, TGamingProfileGlyph> = {
  competitive: 'competitive',
  battle: 'battle',
  tactical: 'tactical',
  moba: 'topDown',
  rpg: 'worlds',
  story: 'story',
};

/** How far each part of the Game filter reaches, in its own dB. */
export interface IGameFilterReach {
  /** How far a quiet step comes up. */
  footstepsDb: number;
  /** How far a voice comes forward. */
  dialogueDb: number;
  /** The bed's gain: down below zero, up above it. */
  environmentDb: number;
}

export interface IGamingProfileFacts {
  glyph: TGamingProfileGlyph;
  /** Its game curve. */
  curve?: IGameCurve;
  /**
   * Whether the card has a curve to speak of: a ready-made profile always
   * does (none is "as the game was mixed"); one of the listener's own only
   * when it plays a game curve.
   */
  showsCurve: boolean;
  /** The Game filter's reach; none while a saved profile has it off. */
  filter?: IGameFilterReach;
  /** The gaming chain the copy's rack starts from. */
  chainId?: string;
  /** What it does to the Room, in the Game filter's words; none to say. */
  roomNote?: string;
}

const reachOf = ({
  lift,
  voices,
  environment,
}: {
  lift: number;
  voices: number;
  environment: number;
}): IGameFilterReach => ({
  footstepsDb: lift * FOOTSTEPS_MAX_LIFT_DB,
  dialogueDb: voices * VOICES_MAX_LIFT_DB,
  environmentDb: environmentDb(environment),
});

/** A profile of the listener's own wears its own picture and no facts. */
export const gamingProfileGlyph = (id: string): TGamingProfileGlyph => {
  const ref = gamingProfileRef(id);
  if (ref?.kind !== 'ready') {
    return 'yours';
  }
  const { preset } = ref;
  return (
    (preset.group === 'kinds'
      ? KIND_GLYPHS[preset.id]
      : GROUP_GLYPHS[preset.group]) ?? 'room'
  );
};

/**
 * What the Room does under it, as the Game filter's picker says it: its own
 * 3D sound, best without the Room, or the room it is best in on headphones.
 * A kind of game leaves the Room as the chain has it: nothing to say.
 */
const roomNoteOf = (
  preset: IFootstepsPreset,
  t: Translate,
): string | undefined => {
  if (preset.room === 'own3d') {
    return t('dsp.game.hintOwn3d');
  }
  if (preset.room === 'none') {
    return t('dsp.game.hintNoRoom');
  }
  const room = isGameRoom(preset.room) ? roomPresetOf(preset.room) : undefined;
  return room
    ? t('dsp.game.hintRoom', { room: t(room.labelKey as TranslationKey) })
    : undefined;
};

/** The facts of a ready-made profile; none for one of the listener's own. */
export const gamingProfileFacts = (
  id: string,
  t: Translate,
): IGamingProfileFacts | undefined => {
  const ref = gamingProfileRef(id);
  if (ref?.kind !== 'ready') {
    return undefined;
  }
  const { preset } = ref;
  return {
    glyph: gamingProfileGlyph(id),
    curve: gameCurveForProfile(preset),
    showsCurve: true,
    filter: reachOf(preset.settings),
    chainId: readyGamingChain(preset),
    roomNote: roomNoteOf(preset, t),
  };
};

/**
 * The facts of one of the listener's own, from what main read of its saved
 * sound: the game curve on its Preset layer, the Game filter while it is on,
 * and its chain (Ivan, 2026-11-04: "make curve also on saved").
 *
 * No Preset layer at all is "no curve", drawn flat as a ready-made one with
 * none is. A Preset layer that is not a game curve (an old row's chain
 * curve) is not drawn: the card has no bands of it to draw, and a flat line
 * would say it plays nothing. Nothing read (an older main) says nothing.
 */
export const yoursProfileFacts = (
  summary: IYoursSoundSummary | undefined,
): IGamingProfileFacts => {
  const curve = summary?.curveId
    ? gameCurveOfVoicing(summary.curveId)
    : undefined;
  return {
    glyph: 'yours',
    curve,
    showsCurve:
      summary !== undefined &&
      (curve !== undefined || summary.curveId === undefined),
    ...(summary?.footsteps ? { filter: reachOf(summary.footsteps) } : {}),
    ...(summary?.chainId ? { chainId: summary.chainId } : {}),
  };
};

/**
 * Lower case and without accents, so "pokemon" finds "Pokémon" and "ÉTÉ"
 * finds "été" in any language the page is in.
 */
export { foldSearchText as searchFold } from '../../common/searchText';

/** Whether every word of a search stands somewhere in a card's words. */
export const matchesSearch = (
  words: readonly string[],
  query: string,
): boolean => {
  return searchMatcher(query)(words.join(' '));
};

/**
 * The rack's stages a shared profile's card and details list after its facts:
 * every stage but the Game filter and the Room, which the facts already say
 * in their own words ("Footsteps +9 dB", "No Room") — listed again by stage
 * name they read as two more things it switches on.
 */
export const sharedRackStages = (dsp: IDspSettings, t: Translate): string[] => {
  const saidByFacts = new Set([t('dsp.footsteps.title'), t('dsp.room.title')]);
  return rackStageNames(dsp, t).filter((name) => !saidByFacts.has(name));
};

/** The picture a game curve's kind wears, for a profile somebody shared. */
const CURVE_GLYPHS: Record<TGameCurveId, TGamingProfileGlyph> = {
  competitive: 'competitive',
  battle: 'battle',
  tactical: 'tactical',
  moba: 'topDown',
  hots: 'topDown',
  rpg: 'worlds',
  story: 'story',
  any: 'room',
};

/**
 * The facts of a profile somebody shared (`gamingShareCode.ts`), read from
 * the code alone as one of Yours is read from its saved sound, with the Room
 * said either way: the person taking it has to know whether it switches
 * their Room on, and the code says which room.
 */
export const sharedProfileFacts = (
  profile: Pick<ISharedGamingProfile, 'dsp' | 'curve'>,
  t: Translate,
): IGamingProfileFacts => {
  const { dsp } = profile;
  const { enabled, lift, voices, environment } = dsp.footsteps;
  const facts = yoursProfileFacts({
    ...(profile.curve ? { curveId: profile.curve.voicingId } : {}),
    ...(dsp.presetId ? { chainId: dsp.presetId } : {}),
    ...(enabled ? { footsteps: { lift, voices, environment } } : {}),
  });
  const room = dsp.room.enabled ? roomPresetOf(dsp.room.presetId) : undefined;
  return {
    ...facts,
    glyph: facts.curve ? CURVE_GLYPHS[facts.curve.curveId] : 'room',
    roomNote: dsp.room.enabled
      ? t('gaming.people.roomOn', {
          room: room
            ? t(room.labelKey as TranslationKey)
            : t('gaming.people.roomCustom'),
        })
      : t('gaming.people.roomOff'),
  };
};
