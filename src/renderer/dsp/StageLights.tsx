/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** How many lights a ladder has: a level moves it by whole lights. */
export const LADDER = 14;

/**
 * The level of a group beside its fader, as a desk shows it: a ladder of
 * lights lit from the foot. Its stage's picture moves it (`--level`), with
 * the figures it draws, so it needs no clock of its own.
 */
const StageLights = ({ group }: { group: string }) => (
  <span className="stage-lights" data-lights={group} aria-hidden="true" />
);

export default StageLights;
