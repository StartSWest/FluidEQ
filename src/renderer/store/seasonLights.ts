/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { readLookPack, type ILookPack } from '../../common/lookPack';
import { createFlagSetting } from '../utils/graphStorage';
import { DEFAULT_THEME } from './defaultThemeKeys';
import lightsFile from './seasonLights.look-pack.json';

/**
 * A STRING OF CHRISTMAS LIGHTS ON THE THEME THAT COMES WITH FLUIDEQ (Ivan,
 * 2026-12-21: "el otro tema que te pedí fue que pusieras como que una
 * lucecita al tema default"). One string along the window's top and nothing
 * else: the snow, the star and the pet's hat are what a Christmas theme
 * brings, and this is the everyday window at Christmas, not that theme.
 *
 * It is a pack of the app's own, drawn as any theme's ornaments are
 * (`wornOrnaments.ts`): outside a window that stands free, inside the edge of
 * one that fills the screen, still for somebody who asked for less motion.
 * Its file is made by nobody's Store and holds the pictures alone.
 *
 * Only on the default theme: another theme says itself what hangs on it, and
 * whoever took the default one off asked for a window with nothing on it.
 */

// Through the packs' own reader, which takes a file's text.
const read = readLookPack(JSON.stringify(lightsFile));
const LIGHTS = read.ok ? read.pack : undefined;

/** On until it is switched off; one answer for every Christmas. */
const setting = createFlagSetting('fluideq.seasonLights', true);

export const setSeasonLights = setting.set;
export const watchSeasonLights = setting.subscribe;

const DECEMBER = 11;
const JANUARY = 0;
/** The day of the Kings, the last the lights are up. */
const LAST_OF_JANUARY = 6;

/** From 1 December to 6 January, by this computer's own calendar. */
export const isLightsSeason = (now: Date): boolean =>
  now.getMonth() === DECEMBER ||
  (now.getMonth() === JANUARY && now.getDate() <= LAST_OF_JANUARY);

/** What hangs on the window for the season with this theme worn, if anything. */
export const seasonLightsFor = (
  pack: ILookPack | undefined,
  now: Date = new Date(),
): ILookPack | undefined => {
  const isBare = !pack?.theme?.ornaments?.length && !pack?.theme?.pet;
  return pack?.id === DEFAULT_THEME &&
    isBare &&
    setting.get() &&
    isLightsSeason(now)
    ? LIGHTS
    : undefined;
};

export const useSeasonLights = (): boolean =>
  useSyncExternalStore(setting.subscribe, setting.get);
