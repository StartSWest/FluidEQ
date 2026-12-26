/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The keys that do what a row of the View menu does, against its switch or its
 * choices (Ivan, 2026-12-25: only full screen and the styles said theirs, and
 * nobody finds a key they are not shown). The row's own control is named without them.
 */
const ViewMenuKeys = ({ keys }: { keys?: readonly string[] }) =>
  keys && (
    <span className="graph-view-menu__keys" aria-hidden>
      {keys.map((key) => (
        <kbd key={key}>{key}</kbd>
      ))}
    </span>
  );

export default ViewMenuKeys;
