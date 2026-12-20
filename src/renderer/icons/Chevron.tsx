/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

/**
 * The one chevron.
 *
 * Every control that opens a list — a select, the Voicing pick, a folding
 * section — draws this: the same stroked path the EQ toolbar's split buttons
 * carry, so a combo and a button that opens a menu say "opens" with one
 * glyph. They used to draw three different ones at three sizes: a filled
 * triangle, a hand-written chevron, and a chevron that pointed sideways and
 * swung down. `App.scss` sizes and colours it under `.chevron` and turns it
 * over while the list is open.
 *
 * Unfilled by its own attribute, not only by `.chevron`'s `fill: none`: a
 * button fills every path that does not say `fill="none"` itself
 * (`Button.scss`), so inside a `.button` the stroke closed into a solid
 * triangle while the same chevron on the EQ mode key stayed an open stroke —
 * four dropdowns in one row with two different arrows (Ivan, 2026-11-28:
 * "make sure all dropdown arrows are same style").
 */
const Chevron = ({ className = '' }: { className?: string }) => (
  <svg
    className={`chevron${className ? ` ${className}` : ''}`}
    fill="none"
    viewBox="0 0 16 16"
    aria-hidden="true"
    focusable="false"
  >
    <path d="M4 6.5l4 4 4-4" />
  </svg>
);

export default Chevron;
