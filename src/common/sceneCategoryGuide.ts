/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  isPlusCategory,
  PLUS_CATEGORIES,
  type TPlusCategory,
} from './plusGallery';

/**
 * What belongs in each of the gallery's categories, in the words the
 * Studio's chat chooses by (Ivan, 2026-12-10: "make the agent preselect the
 * best categories too, 2 of them, so when the user wants to publish the
 * categories are already preset"). A record over the list, so a category
 * added to it cannot reach the chat without its words. English: it is read
 * by a model.
 */
const CATEGORY_GUIDE: Record<TPlusCategory, string> = {
  spectrums:
    'a graph of the sound itself: waves, bars, lines or meters on real frequencies',
  music: 'instruments, records, players, speakers, studios, stages',
  nature: 'land, plants, forests, mountains, skies',
  seasons: 'weather and the year: rain, snow, storms, autumn, spring',
  water: 'sea, lakes, rivers, rain on water, underwater',
  cities: 'streets, skylines, buildings, neon signs',
  cozy: 'a warm room, a window seat, a cafe, a desk by lamplight',
  'still-life': 'one arranged object or a few: glass, fruit, tools, a vase',
  space: 'planets, stars, galaxies, orbits',
  'sci-fi': 'machines, ships, screens and worlds of the future',
  fantasy: 'magic, castles, dragons, places that could not be',
  characters: 'a person or a figure is the subject',
  anime: 'drawn in the manner of Japanese animation',
  animals: 'an animal is the subject',
  party: 'clubs, lasers, disco, confetti, fireworks',
  travel: 'a place to go, or the way there: roads, trains, flights',
  'fire-light': 'fire, sparks, lamps, beams, glow',
  'retro-games': 'pixels, arcades, consoles',
  minimal: 'very little on an empty ground',
  abstract: 'shapes, colour and motion that show no thing',
  'worlds-3d': 'a solid place with depth, seen through a camera',
  other: 'only when nothing above fits',
};

/** The categories with what belongs in each, a line apiece, for the chat. */
export const categoryGuideLines = (): string =>
  PLUS_CATEGORIES.map((name) => `- ${name}: ${CATEGORY_GUIDE[name]}`).join(
    '\n',
  );

/** As many as a scene is filed under: the first the one its card names. */
export const MAX_SCENE_CATEGORIES = 2;

/**
 * Up to two categories out of whatever an AI or a file says, in the order
 * said: a word that is not one is passed over, as is one said twice.
 */
export const readSceneCategories = (value: unknown): TPlusCategory[] =>
  Array.isArray(value)
    ? [...new Set(value.filter(isPlusCategory))].slice(0, MAX_SCENE_CATEGORIES)
    : [];
