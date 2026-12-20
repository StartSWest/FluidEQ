/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * The headphone correction page fills its stage card. Put in the card's body
 * (a wrapping row whose children take only what their content asks), the
 * whole correction library stood in a column about 380px wide with the rest
 * of the card empty (Ivan, 2026-12-16: "WHT happened with my headset
 * corretion page insed dps").
 */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const games = styleRules(compileStylesheet('Games.scss'));
const cards = styleRules(compileStylesheet('_dspCards.scss'));

describe('the headphone correction page in its stage card', () => {
  it('stands in a body that sizes its children by their content', () => {
    // The control: the body is the wrapping row that shrank the page.
    const body = cards.find((rule) =>
      rule.selectors.includes('.dsp-card-body'),
    );
    expect(body?.declarations.get('display')).toBe('flex');
    expect(body?.declarations.get('flex-wrap')).toBe('wrap');
  });

  it('takes the whole width of that body', () => {
    const page = games.find((rule) =>
      rule.selectors.includes('.dsp-card-body > .gaming-headset'),
    );
    expect(page?.declarations.get('flex')).toBe('1 1 100%');
    expect(page?.declarations.get('width')).toBe('100%');
  });
});
