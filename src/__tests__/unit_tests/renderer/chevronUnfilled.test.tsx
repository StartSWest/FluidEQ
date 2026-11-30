/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import '@testing-library/jest-dom';
import { render } from '@testing-library/react';
import Chevron from 'renderer/icons/Chevron';

// Ivan, 2026-11-28: "make sure all dropdown arrows are same style ... filled
// or no filled on all 4". A button fills every path that does not say
// `fill="none"` itself (`.button path:not([fill='none'])`, Button.scss), and
// spares only an svg that says it (`svg[fill='none'] path`). The chevron
// said it in CSS alone, so inside a `.button` it closed into a solid
// triangle while the EQ mode key's stayed a stroke. Jsdom applies no
// stylesheet, so the attribute the rule keys on is what is held here.
describe('the one chevron', () => {
  it('says it is unfilled on itself, where a button’s fill rule can see it', () => {
    const { container } = render(
      <button type="button" className="button small subtle">
        <Chevron />
      </button>,
    );
    const svg = container.querySelector('svg.chevron');
    expect(svg).toHaveAttribute('fill', 'none');
    expect(svg?.matches("svg[fill='none']")).toBe(true);
  });
});
