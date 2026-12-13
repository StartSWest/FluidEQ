/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IDspSettings } from '../dsp/chain';
import type { TKnobEqVoice } from '../dsp/knobEqStage';
import { genreTextureFor } from '../soundChat/genreTexture';
import { smartDeviation, type ISmartBalance } from './smartBalance';
import {
  SMART_BRIGHT_TOP_DB,
  SMART_DEEP_BOTTOM_DB,
  type TSmartRetouchWord,
  type TSmartWhy,
} from './smartRack';

/**
 * THE KNOB EQ IN A SMART EQ PRESET (Ivan, 2026-12-11: Smart EQ and Tune with
 * AI "also include this new filter in its consideration to also tune things
 * using this filter").
 *
 * Smart EQ's rules take from a finished record or leave it alone
 * (`smartRack.ts`): a measurement never switches harmonics on. A retouch is
 * not a measurement, it is the listener asking, in one press, for a
 * character: Warmer, Brighter, More bass. The Curve gives each its tone, as
 * it always did, and the knob EQ's Texture now gives it the part no curve
 * has: Valve for warmth, Silk for air, Iron for weight. Its three ranges
 * stay flat, because tone goes in the Curve.
 *
 * The measured rules still take away: no Silk on a top that is already
 * bright, no Iron under a bottom that is already deep, by the figures the
 * Exciter and Bass Forge are held to.
 *
 * With no retouch pressed, the style's own Texture (Ivan, 2026-12-13, "Sí,
 * todo" to the genre table, Smart EQ included): the voice and amount the
 * sound chat starts from for that genre (`genreTexture.ts`), under the same
 * two rules, and at half on a master limited so hard that harmonics are
 * heard as grit.
 *
 * The amounts are mine, chosen quiet (a third of the dial, where a loud
 * tone carries its strongest harmonic some 35 dB under it), and are the
 * maintainer's to listen to and change.
 */

type TTexturedWord = Extract<
  TSmartRetouchWord,
  'warmer' | 'brighter' | 'moreBass'
>;

export const SMART_TEXTURE: Record<
  TTexturedWord,
  { voice: TKnobEqVoice; texture: number }
> = {
  warmer: { voice: 'valve', texture: 0.3 },
  brighter: { voice: 'silk', texture: 0.3 },
  moreBass: { voice: 'iron', texture: 0.4 },
};

/** True peak over loudness under this, dB: a master limited hard. */
export const SMART_CRUSHED_CREST_DB = 9;

export interface ISmartTextureAsk {
  settings: IDspSettings;
  /** The genre preset the preset was made from, by its id. */
  genre?: string | undefined;
  /** The record's true peak over its loudness, dB. */
  crestDb?: number | undefined;
  /** The retouches pressed: the tone's, and the bass's. */
  tone?: 'warmer' | 'brighter';
  bass?: 'moreBass' | 'lessBass';
  balance: ISmartBalance | undefined;
}

/**
 * The retouch whose texture plays. One voice plays at a time, so the tone's
 * word comes before the bass's; a word the record's own figures speak
 * against gives way to the other.
 */
const texturedWord = ({
  tone,
  bass,
  balance,
}: Omit<ISmartTextureAsk, 'settings'>): TTexturedWord | undefined => {
  const isBright = smartDeviation(balance, 6_300, 12_500) > SMART_BRIGHT_TOP_DB;
  const isDeep = smartDeviation(balance, 50, 80) > SMART_DEEP_BOTTOM_DB;
  if (tone === 'warmer' || (tone === 'brighter' && !isBright)) {
    return tone;
  }
  return bass === 'moreBass' && !isDeep ? bass : undefined;
};

const textured = (
  settings: IDspSettings,
  voice: TKnobEqVoice,
  texture: number,
): IDspSettings => ({
  ...settings,
  knobEq: {
    ...settings.knobEq,
    voice,
    texture,
    enabled: true,
    presetId: '',
    isolate: false,
  },
});

/**
 * The style's own texture, or none: none where its row has none, and none
 * where this record's own figures speak against the voice.
 */
const styleTexture = ({
  genre,
  crestDb,
  balance,
}: Omit<ISmartTextureAsk, 'settings'>):
  { voice: TKnobEqVoice; texture: number; halved: boolean } | undefined => {
  const row = genre === undefined ? undefined : genreTextureFor(genre);
  if (row?.voice === undefined || row.voice === null) {
    return undefined;
  }
  const isBright = smartDeviation(balance, 6_300, 12_500) > SMART_BRIGHT_TOP_DB;
  const isDeep = smartDeviation(balance, 50, 80) > SMART_DEEP_BOTTOM_DB;
  if ((row.voice === 'silk' && isBright) || (row.voice === 'iron' && isDeep)) {
    return undefined;
  }
  const halved = crestDb !== undefined && crestDb < SMART_CRUSHED_CREST_DB;
  return {
    voice: row.voice,
    texture: halved ? row.amount / 2 : row.amount,
    halved,
  };
};

/** The rack with a retouch's or the style's texture on its knob EQ, and why. */
export const smartTexture = ({
  settings,
  ...asked
}: ISmartTextureAsk): { settings: IDspSettings; why?: TSmartWhy } => {
  const word = texturedWord(asked);
  if (word !== undefined) {
    const { voice, texture } = SMART_TEXTURE[word];
    return {
      settings: textured(settings, voice, texture),
      why: { code: 'retouch', which: word },
    };
  }
  // A word pressed that its figures took away leaves the style's texture
  // out too: the member asked for that character, not this one.
  if (asked.tone !== undefined || asked.bass === 'moreBass') {
    return { settings };
  }
  const style = styleTexture(asked);
  if (style === undefined) {
    return { settings };
  }
  return {
    settings: textured(settings, style.voice, style.texture),
    why: { code: 'style', halved: style.halved },
  };
};
