/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * How far a value eased with a half-life of `halfLifeMs` moves towards its
 * target in `deltaMs`, 0..1: the same easing whatever the frame rate.
 *
 * A module of its own, with nothing imported, because the scene workers use
 * it too (`sceneSlope.ts`, run by the grid check in the scene still worker):
 * taken from `analysisFrame.ts`, it brought the window's colour theme with
 * it, which writes a style into `document`, and the worker has none - every
 * grid check came back "unavailable".
 */
const easeFactor = (deltaMs: number, halfLifeMs: number): number =>
  halfLifeMs <= 0 ? 1 : 1 - 2 ** (-deltaMs / halfLifeMs);

export default easeFactor;
