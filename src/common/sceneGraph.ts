/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import {
  rangeMoves,
  readSceneCamera,
  type ISceneCameraLimits,
} from './sceneCamera';

/**
 * A graph scene: one that draws the spectrum where the graph draws it, each
 * frequency over its own line of the grid (`graph: true` in `pack.json`).
 *
 * The mark is the author's promise that 20 Hz and 20 kHz are where the band
 * the scene is handed (`uSpectrumRect`) says they are - a flat scene by
 * placing frequency `f` at `mix(r.x, r.y, log(f / 20) / log(1000))`, a 3D
 * world by naming the line it draws them along (`axis`, `sceneWorldAxis.ts`),
 * which FluidEQ then lays on the band through its lens. It is what lets the
 * graph look closer at a stretch of frequencies with the scene following, and
 * only a graph scene may: Ivan, 2026-12-06, "si solo con escenas de grafica".
 * Every other scene is a picture under the grid, and its band never moves.
 *
 * An older FluidEQ ignores the field and plays the scene as it always did.
 */

/** `true` for a graph scene; anything else, including absent, is none. */
export const readSceneGraph = (value: unknown): true | undefined =>
  value === true ? true : undefined;

/**
 * What a viewer may do to a graph scene's camera: raise or lower it, never
 * turn it or move it in or out.
 *
 * A turn to the side carries every frequency off its line, which is the one
 * thing a graph scene promises not to do. A camera's zoom is taken too: the
 * gesture that zooms it (Ctrl and the wheel, or a pinch) is the graph's own
 * closer look over a graph scene, and a world's lens is fitted to the band
 * every frame, so the zoom would only bend its perspective. Raising it keeps
 * the line across the picture, so that stays where the author allowed it.
 * Nothing left to move is no camera at all, as `readSceneCamera` answers it.
 */
export const graphSceneCamera = (
  limits: ISceneCameraLimits | undefined,
): ISceneCameraLimits | undefined =>
  limits && rangeMoves(limits.pitch)
    ? { ...limits, yaw: [0, 0], zoom: [1, 1] }
    : undefined;

/** A pack's `camera`, as a graph scene or any other scene is let turn. */
export const sceneCameraOf = (
  raw: unknown,
  graph: boolean,
): ISceneCameraLimits | undefined =>
  graph ? graphSceneCamera(readSceneCamera(raw)) : readSceneCamera(raw);
