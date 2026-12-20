/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Under a theme whose open tab is a shape (a key or a capsule), the EQ
 * page's head stands that shape in the middle of its band. The band was
 * built for a line under the row: its top edge (1px) over the row, and
 * under it the row's rule (1px), the row's 4px and the band's 1px, so a
 * 30px shape centred on the 40px row stood 6px from the band's top and 11px
 * from its foot (Ivan, 2026-12-16: "the top options for main eq doesn't look
 * centre vertically, specially when they are buttons"). Measured in the
 * harness on Carbon racing: 8.5px from both once the row's 4px is shared,
 * the band's 47px unchanged.
 */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const rails = styleRules(compileStylesheet('ThemeRails.scss'));
const app = styleRules(compileStylesheet('App.scss'));

const px = (value: string | undefined) => Number.parseFloat(value ?? 'NaN');

describe("the EQ head's tabs under a shaped mark", () => {
  const row = app.find((rule) =>
    rule.selectors.includes('.workspace-section-header'),
  );
  const shaped = rails.find((rule) =>
    rule.selectors.some(
      (selector) =>
        selector.includes('data-frame-tabs=capsule') &&
        selector.includes('data-frame-tabs=key') &&
        selector.includes('.center-head--eq > .workspace-section-header'),
    ),
  );

  it("finds the row's own space under it", () => {
    // The control: the 4px a line mark sits on.
    expect(px(row?.declarations.get('margin-bottom'))).toBe(4);
  });

  it('shares that space so the shape stands in the middle of the band', () => {
    expect(shaped).toBeDefined();
    const top = px(shaped?.declarations.get('margin-top'));
    const bottom = px(shaped?.declarations.get('margin-bottom'));
    // Above: the band's 1px edge and the margin. Below: the rule, the margin
    // and the band's 1px. Equal, and the band keeps its height.
    expect(1 + top).toBe(1 + bottom + 1);
    expect(top + bottom).toBe(4);
  });
});
