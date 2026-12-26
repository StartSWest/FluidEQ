/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { readLookPack, type ILookPack } from '../../common/lookPack';
import { isInSeason } from '../../common/lookPackOrnaments';
import { createFlagSetting } from '../utils/graphStorage';
import { defaultThemeId } from './lookStoreState';
import lightsFile from './seasonLights.look-pack.json';

/**
 * CHRISTMAS ON THE THEME THAT COMES WITH FLUIDEQ (Ivan, 2026-12-21: "el otro
 * tema que te pedí fue que pusieras como que una lucecita al tema default";
 * then "no le pusiste gorro al pet ni los leds a la ventana de what new y
 * todas las modals", and the lights inside "debajo en el gráfico", not along
 * the title bar). A string of lights from the top of the EQ's graph, and the
 * pet's hat. No snow and no star: this is the everyday window at Christmas, not
 * the Christmas theme. Nothing outside the window (2026-12-25: "those christmas
 * crap outside sucks"), and no longer one on every dialog: seen on a question
 * that is read and answered, it was in the way (the same day: "los lights feos
 * esos", off "todas las ventanas").
 *
 * It is a pack of the app's own, drawn as any theme's ornaments are
 * (`wornOrnaments.ts`), still for somebody who asked for less motion. Its
 * file is made by nobody's Store and holds the pictures alone.
 *
 * Only on the default theme, and only while that one brings nothing of its
 * own: a version of it put up with ornaments wins (Ivan, 2026-12-21: "la idea
 * es que yo pueda actualizar el default desde el admin"). Another theme says
 * itself what hangs on it, and whoever took the default one off asked for a
 * window with nothing on it.
 *
 * Any theme's ornaments may have a season (`IOrnamentSeason`): out of it they
 * are not there, and in it one switch takes them off.
 */

// Through the packs' own reader, which takes a file's text.
const read = readLookPack(JSON.stringify(lightsFile));
const LIGHTS = read.ok ? read.pack : undefined;

/** On until it is switched off; one answer for every season. */
const setting = createFlagSetting('fluideq.seasonLights', true);

export const setSeasonLights = setting.set;
export const watchSeasonLights = setting.subscribe;

/** The pack whose ornaments a worn theme hangs: its own, or the app's. */
const dressOf = (pack: ILookPack | undefined): ILookPack | undefined => {
  if (pack?.theme?.ornaments?.length || pack?.theme?.pet) {
    return pack;
  }
  return pack !== undefined && pack.id === defaultThemeId()
    ? LIGHTS
    : undefined;
};

/** Whether the worn theme hangs something now that the season will take away. */
export const isDressedForSeason = (
  pack: ILookPack | undefined,
  now: Date = new Date(),
): boolean => {
  const season = dressOf(pack)?.theme?.season;
  return season !== undefined && isInSeason(season, now);
};

/** What hangs on the window with this theme worn, if anything. */
export const ornamentsFor = (
  pack: ILookPack | undefined,
  now: Date = new Date(),
): ILookPack | undefined => {
  const dress = dressOf(pack);
  const season = dress?.theme?.season;
  return season === undefined || (setting.get() && isInSeason(season, now))
    ? dress
    : undefined;
};

export const useSeasonLights = (): boolean =>
  useSyncExternalStore(setting.subscribe, setting.get);
