/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Auto's glyph: two arrows chasing each other round, the looks coming back one
 * after another. One drawing for every place Auto is offered — the graph's
 * foot, the look picker's bar and the help's figure of the foot — so the
 * three can never drift into three different arrows.
 */
export default function AutoCycleIcon({
  className = 'graph-auto-cycle__icon',
}: {
  className?: string;
}) {
  return (
    <svg className={className} viewBox="0 0 16 16" aria-hidden>
      <path d="M13.2 7.2a5.2 5.2 0 0 0-9.3-2.6" />
      <path d="M3.4 1.9v2.9h2.9" />
      <path d="M2.8 8.8a5.2 5.2 0 0 0 9.3 2.6" />
      <path d="M12.6 14.1v-2.9H9.7" />
    </svg>
  );
}
