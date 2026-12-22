/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type * as d3 from 'd3';

/**
 * Ends every glide under way in a group that a d3 axis draws.
 *
 * An axis called with a transition puts one on each tick, rule and name, and
 * the group's own `interrupt()` ends only the group's. A glide left running
 * went on to where its tick stood at the size before: a theme that moves the
 * graph's edges as it goes on left every frequency name 1.8% to the right of
 * its line, and 10k Hz under the decibels beside it (2026-12-22).
 */
const stopGlides = (
  group: d3.Selection<SVGGElement, unknown, null, undefined>,
) => {
  group.selectAll('*').interrupt();
  return group.interrupt();
};

export default stopGlides;
