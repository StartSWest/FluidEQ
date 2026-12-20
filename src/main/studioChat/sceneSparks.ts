/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { randomInt } from 'crypto';

/**
 * Real things a scene's concept can start from, three drawn at random for
 * every new scene and every set of ideas (`scenesTool.ts`).
 *
 * A model asked the same open thing makes the same scene: three Studio chats
 * told "make me a new visualizer for my music" on 2026-12-11 all made a
 * glowing plankton wave on a beach, and three on the brief before all made a
 * ridge over still water under a moon. Its own sampling never gets it far
 * from its favourite, and an example written into the brief becomes the
 * favourite (the plankton came from "the bass is a tide"). Chance has to come
 * from outside the model, so the brief names no example and this does.
 *
 * Things, materials and instruments, never looks or scenes: each is
 * somewhere to start the question "what is the sound in this picture", and
 * the assistant may combine them or go elsewhere.
 */
export const SCENE_SPARKS = [
  'a plucked string',
  'ferrofluid on a magnet',
  'sand on a vibrating plate',
  'a candle flame in a draught',
  'smoke rising in still air',
  'ink dropped into water',
  'a bent neon tube',
  'a seismograph pen on a paper roll',
  'iron filings round a magnet',
  'rain running down a window',
  'dew on a spider web',
  'frost growing across glass',
  'a lava lamp',
  'a laser fanned through haze',
  'sparks from a Tesla coil',
  'a pendulum drawing a harmonograph',
  'organ pipes',
  'wind chimes',
  'wheat moving in wind',
  'a jellyfish pulsing',
  'a fibre-optic lamp',
  'a stained-glass window',
  'a glass marimba',
  'a heart monitor trace',
  'a weather radar sweep',
  'the grooves of a record',
  'tape reels and a VU needle',
  'a mixing desk of faders',
  'a soap film catching colour',
  'sand pouring through an hourglass',
  'threads on a loom',
  'tracks in a cloud chamber',
  'a flag in the wind',
  'sparks over a bonfire',
  'a beaded curtain',
  'fountain jets',
  'a ribbon dancer',
  'paper lanterns on a string',
  'light split by a prism',
  'a struck bell',
  'a pool of mercury',
  'a slinky',
  'the ridge of a dune',
  'a magic-eye tuning tube',
  'nixie tubes',
  'a dot-matrix sign',
  'a phosphor oscilloscope',
  'a vectorscope figure',
  'cymbal shimmer',
  'a speaker cone pushing air',
  'ripples on a pond',
  'a field of fireflies',
  'a kaleidoscope',
  'ice cracking on a lake',
  'a gas burner ring',
  'molten glass on a pipe',
  'a sundial shadow',
  'clockwork gears',
  'a lighthouse lens',
  'chalk on a blackboard',
  'a city skyline at night',
  'clouds over a mountain',
  'a coral reef',
  'kelp in a current',
  'a flock of starlings',
  'a pinball table',
  'a neon sign of letters',
  'a theatre curtain',
  'circuit traces on a board',
  'a printing press',
] as const;

/** `count` different sparks, chosen with `pick` (a random index below its bound). */
export const drawSparks = (
  count: number,
  pick: (below: number) => number = randomInt,
): string[] => {
  const left = [...SCENE_SPARKS];
  return Array.from({ length: Math.min(count, left.length) }, () => {
    const [chosen] = left.splice(pick(left.length), 1);
    return chosen;
  });
};

/** What the assistant is told with them. */
export const sparksLine = (sparks: readonly string[]) =>
  `Three real things that make sound visible, drawn at random for this scene or these ideas, so that they are not what a model always makes: ${sparks.join('; ')}. Start the concept from one of them or join two; go elsewhere only for an idea better than all three. Decide what the sound IS in the picture before anything else, and never take one of the member's scenes or ideas above as the start.`;
