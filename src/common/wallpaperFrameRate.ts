/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IScenePerformance, TSceneFrameRate } from './scenePerformance';

/**
 * How often the desktop backgrounds draw, a choice of their own (Ivan,
 * 2026-11-30: "fluid eq creo que pone los fondos a todo trapo full fps,
 * necesita también set 30, 60 or display like the wallpapers app").
 *
 * The backgrounds used to draw at the window's scene frame rate, whose start
 * is `display`: every frame the monitor shows, on every monitor, behind
 * everything, all day. FluidWallpapers offers exactly these three under the
 * same words and starts at thirty, and the two apps hand the same desktop to
 * each other, so a background plays at the same rate whichever engine draws
 * it. Apart from the graph's choice: capping the desktop never caps the EQ
 * graph, and the reverse.
 *
 * Battery keeps the engine's own rule (`display` is held to sixty there), and
 * the quality stays the window's: only the rate is the backgrounds' own.
 */
export type TWallpaperFrameRate = Extract<
  TSceneFrameRate,
  'thirty' | 'sixty' | 'display'
>;

/** In the order the dialog shows them, as FluidWallpapers' settings do. */
export const WALLPAPER_FRAME_RATES: readonly TWallpaperFrameRate[] = [
  'thirty',
  'sixty',
  'display',
];

/** A new install's, and FluidWallpapers': smooth, and light on the machine. */
export const DEFAULT_WALLPAPER_FRAME_RATE: TWallpaperFrameRate = 'thirty';

export const isWallpaperFrameRate = (
  raw: unknown,
): raw is TWallpaperFrameRate =>
  WALLPAPER_FRAME_RATES.some((rate) => rate === raw);

/**
 * The backgrounds' rate for somebody who had backgrounds before it was a
 * choice of their own, from the window's rate they were drawn at. A cap of 30
 * or 60 was somebody's deliberate choice and stays; `display` was the start
 * nobody chose, and is what Ivan reported, so it becomes the new start; 15 is
 * not a choice the backgrounds offer, and its nearest is thirty.
 */
export const wallpaperFrameRateFrom = (
  windowRate: TSceneFrameRate,
): TWallpaperFrameRate =>
  windowRate === 'sixty' ? 'sixty' : DEFAULT_WALLPAPER_FRAME_RATE;

/**
 * What a monitor's background draws by: the window's quality, at the
 * backgrounds' own rate.
 *
 * This is where a rate the other app hands over will apply. Once desktop
 * sharing's `IPlay` carries `frameRate` (FluidWallpapers' engine-priority
 * protocol; `protocol.ts` is copied from it, never edited here), FluidEQ's
 * own `state` names this rate for every monitor it plays (`playOf`), and a
 * desk carried on from FluidWallpapers (`choiceOf`) makes the rate it was
 * played at the backgrounds' rate, so the dialog shows what is playing and
 * either engine picks the desktop up as the other left it.
 */
export const backgroundPerformance = (
  windowPerformance: IScenePerformance,
  frameRate: TWallpaperFrameRate,
): IScenePerformance => ({ ...windowPerformance, frameRate });
