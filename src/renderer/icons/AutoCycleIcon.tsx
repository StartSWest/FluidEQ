/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * Auto's glyph: two arrows chasing each other round, the looks coming back one
 * after another. Drawn in the look picker's bar, the one place Auto is set,
 * and in the help's figure of that bar.
 */
export default function AutoCycleIcon() {
  return (
    <svg className="look-picker__auto-icon" viewBox="0 0 16 16" aria-hidden>
      <path d="M13.2 7.2a5.2 5.2 0 0 0-9.3-2.6" />
      <path d="M3.4 1.9v2.9h2.9" />
      <path d="M2.8 8.8a5.2 5.2 0 0 0 9.3 2.6" />
      <path d="M12.6 14.1v-2.9H9.7" />
    </svg>
  );
}
