/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * What the look bar's Edit look key says: its word where the bar has room,
 * its pencil where it does not (`GraphGallery.scss`, the narrow tier). The
 * word stays in the button either way, so it is still the key's name.
 *
 * The bar went to two lines when the plot narrowed, its switches wrapped
 * under the credit (Ivan, 2026-12-14: "this bar jumps into to lines when
 * strecing fix this"): the worded key was the widest thing on it.
 */
const EditLookKeyFace = ({ label }: { label: string }) => (
  <>
    <svg
      className="graph-solo__glyph"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
    >
      <path d="M10.6 2.9l2.5 2.5-7.4 7.4-3.2.7.7-3.2zM9.2 4.3l2.5 2.5" />
    </svg>
    <span className="graph-solo__word">{label}</span>
  </>
);

export default EditLookKeyFace;
