/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { TKnobEqVoice } from '../dsp/knobEqStage';

/**
 * THE KNOB EQ'S TEXTURE, GENRE BY GENRE (Ivan, 2026-12-13: Tune with AI "needs
 * to be very smart about using the filters dude and types for different
 * genres"; he approved this table and its amounts after listening, "Sí,
 * todo").
 *
 * The voice and amount a record of each genre preset gets with nobody asking,
 * or none. Every row agrees with that genre's own research
 * (`dsp/genres/*.ts`): where it keeps harmonics off - jazz, because they
 * colour horns and piano; metal, because it is distortion already - this does
 * too. The amounts are written for the voices' reach in the engine
 * (`knob_eq_bend.h`), where 0.3 is heard about as much in every voice.
 *
 * The sound chat reads it with a genre's notes; Smart EQ puts it on a preset
 * it makes. Both still let the record's own figures take it away
 * (`genreTextureFor`'s callers). Kept out of `dsp/` on purpose: every file
 * there is in the DSP receipts' fingerprint.
 */
export type TGenreTexture =
  | { voice: TKnobEqVoice; amount: number; why: string }
  | { voice: null; why: string };

const on = (
  voice: TKnobEqVoice,
  amount: number,
  why: string,
): TGenreTexture => ({ voice, amount, why });

const off = (why: string): TGenreTexture => ({ voice: null, why });

export const GENRE_TEXTURE: Readonly<Record<string, TGenreTexture>> = {
  // Pop
  pop: off("the maintainer's approved Pop voicing stays as it is"),
  dancePop: off('arrives bright and limited: more harmonics only harden it'),
  indiePop: on('tape', 0.3, 'its half lo-fi warmth is the sound'),
  synthPop: on(
    'valve',
    0.2,
    'a little low-mid body, the one thing those 80s mixes welcome',
  ),
  newWave: on('tape', 0.25, 'body for thin originals, the snap left alone'),
  kPop: off("the maintainer's approved K-pop voicing stays as it is"),
  jPop: off('a dense bright wall with distorted guitars already in it'),
  cPop: on(
    'valve',
    0.3,
    'the console warmth of classic Mandopop, under the voice',
  ),
  ballad: off('with the voice this close, harmonics land on its sibilants'),
  // Rock
  rock: on('tape', 0.25, 'holds the mix together without fizz on the guitars'),
  popRock: off('masters as finished and bright as pop'),
  classicRock: on('tape', 0.4, 'recorded to tape: that warmth is the sound'),
  alternativeRock: off('fuzz, and masters among the most clipped there are'),
  indieRock: on('tape', 0.3, 'a warm room, dark on purpose'),
  progressiveRock: on(
    'tape',
    0.2,
    'analogue and dynamic; little, to keep the detail',
  ),
  hardRock: on(
    'tape',
    0.2,
    'rounds the peaks; the valves are in the amplifiers already',
  ),
  metal: off('distortion already: more would only add fizz'),
  punk: off('nothing brighter than the band played it'),
  popPunk: off('crushed, bright masters'),
  grunge: on('tape', 0.3, 'a thick middle and a dull top, on purpose'),
  // Country and acoustic
  country: on(
    'silk',
    0.2,
    'presence and a little air, lighter than it used to be',
  ),
  modernCountry: off('pop production with 808s, and very loud masters'),
  americana: on('tape', 0.35, 'a band in one room, often to tape'),
  bluegrass: on('silk', 0.2, 'air over the banjo and mandolin'),
  folk: on('silk', 0.2, 'natural air above 7 kHz'),
  acoustic: on('silk', 0.2, "air on the guitar's strings"),
  singerSongwriter: on(
    'valve',
    0.25,
    'body for the voice, never harmonics on its sibilants',
  ),
  // Hip-hop, R&B, soul and funk
  hiphop: off('samples, vinyl and 808s arrive saturated already'),
  rap: off("a bass's harmonics land on the chest of the voice"),
  trap: off("Bass Forge already gives the 808's ladder of harmonics"),
  rnb: on('valve', 0.2, 'warmth only: air would land on the breaths'),
  soul: on('valve', 0.4, 'tape, valves and a live band: it is the sound'),
  neoSoul: on('tape', 0.3, 'warm, the hits never squeezed'),
  funk: on('valve', 0.3, 'warmth in the bass and the middle, never brightness'),
  disco: on('tape', 0.25, 'holds the wall of strings together, no wider'),
  // Jazz and classical
  jazz: off('its own research: harmonics colour horns and piano'),
  smoothJazz: on('valve', 0.2, 'warmth, never presence on the saxophone'),
  fusion: off('instruments that make their own harmonics'),
  blues: off('the overdrive is the sound already'),
  classical: off('the recording is what is heard'),
  orchestra: off('the recording is what is heard'),
  opera: off('the voice projects on its own'),
  piano: off('harmonics turn chords to grit'),
  strings: off('bowed strings are rich in harmonics already'),
  // Electronic
  electronic: off('loud, finished masters'),
  edm: off('a clipped master: nothing between the record and its ceiling'),
  house: off('the pump is the groove: the kick is left alone'),
  techno: off('dark and narrow on purpose'),
  trance: off('supersaws make plenty of top already'),
  drumBass: off('the break is the identity: nothing hardens it'),
  dubstep: off('the growl is distortion already'),
  downtempo: on('tape', 0.3, 'vinyl grain and dub basses'),
  chillout: on('silk', 0.2, 'a little air, no pressure'),
  lofi: on('tape', 0.4, 'dark and dusty: tape is the genre'),
  ambient: off('made for low levels, nothing on top of it'),
  newAge: off("its air is the curve's, not harmonics"),
  // Reggae
  reggae: on('tape', 0.2, "an analogue era; the warmth stays the curve's"),
  dub: on('tape', 0.4, 'made with tape echo'),
  dancehall: off('digital riddims over an 808 sub'),
  ska: on('tape', 0.3, '1960s records, tape-saturated'),
  // Latin
  latin: off('bolero to dembow: the plainest row'),
  latinPop: off(
    'its Exciter already gives the warmth the maintainer asked for',
  ),
  reggaeton: off('an 808 saturated already'),
  salsa: on(
    'valve',
    0.3,
    'warmth in the tumbao and the brass, as on analogue records',
  ),
  bachata: off('tiring when anything is added at 3-8 kHz'),
  merengue: off('saxophones and güira are bright already'),
  cumbia: on('tape', 0.3, 'warm and mid-forward'),
  bossaNova: on('valve', 0.3, 'warmth for the nylon guitar'),
  samba: off("the percussion's attack leads"),
  flamenco: on('valve', 0.2, 'body, never top'),
  regionalMexican: off('nothing on brass and accordion'),
  corridos: off('the 808 brings its own sub'),
  // World and spiritual
  afrobeat: on('tape', 0.35, 'big 1970s bands on analogue masters'),
  afrobeats: off('a clean sub that wants no grit'),
  amapiano: off("the log drum's one rule: no saturation"),
  highlife: on('tape', 0.25, 'warmth for the older recordings'),
  world: off('recordings made every way there is: the least'),
  bollywood: off('film backdrops wide and loud already'),
  bhangra: off("the dhol's crack leads"),
  indianClassical: off('the jivari bridge makes the harmonics'),
  arabicPop: off('its Exciter warms the voice already'),
  turkishPop: off('its Exciter warms the voice already'),
  gospel: on('valve', 0.3, 'warmth for choir, organ and voice'),
  christian: off('guitars very wide already; the arc is kept'),
};

/** A genre preset's texture, by the preset's id; undefined for any other. */
export const genreTextureFor = (genre: string): TGenreTexture | undefined =>
  Object.prototype.hasOwnProperty.call(GENRE_TEXTURE, genre)
    ? GENRE_TEXTURE[genre]
    : undefined;
