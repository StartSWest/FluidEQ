/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What a new Studio project holds: FluidEQ's template, a scene that already
 * moves, or nothing yet (Ivan, 2026-12-10: "an option to use default template
 * or blank project").
 */
export const PROJECT_STARTS = ['template', 'blank'] as const;
export type TProjectStart = (typeof PROJECT_STARTS)[number];

export const isProjectStart = (value: unknown): value is TProjectStart =>
  (PROJECT_STARTS as readonly unknown[]).includes(value);
