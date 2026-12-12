/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { IDspSettings } from '../dsp/chain';
import type { TKnobEqVoice } from '../dsp/knobEqStage';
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

export interface ISmartTextureAsk {
  settings: IDspSettings;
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

/** The rack with the retouch's texture on its knob EQ, and why. */
export const smartTexture = ({
  settings,
  ...asked
}: ISmartTextureAsk): { settings: IDspSettings; why?: TSmartWhy } => {
  const word = texturedWord(asked);
  if (word === undefined) {
    return { settings };
  }
  return {
    settings: {
      ...settings,
      knobEq: {
        ...settings.knobEq,
        ...SMART_TEXTURE[word],
        enabled: true,
        presetId: '',
        isolate: false,
      },
    },
    why: { code: 'retouch', which: word },
  };
};
