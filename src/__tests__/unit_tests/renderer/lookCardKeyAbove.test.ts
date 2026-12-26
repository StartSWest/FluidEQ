/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A card's name stretches its click target over the whole card, so a click
 * anywhere opens the card's page. A key on the card answers only if it
 * stands above that target. A look card's Wear it stood under it: it opened
 * the look's page instead of putting the look on, whatever its handler said
 * (Ivan, 2026-12-16: "the wear it button ... still sending me inside"). The
 * component test pressed the key itself and could not see it.
 */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const rules = styleRules(compileStylesheet('_galleryBrowse.scss'));

const zOf = (selector: string): number | undefined => {
  const rule = rules.find(
    (each) =>
      each.selectors.includes(selector) && each.declarations.has('z-index'),
  );
  const z = rule?.declarations.get('z-index');
  return z === undefined ? undefined : Number(z);
};

describe("a card's keys and the name's stretched target", () => {
  const target = zOf('.gallery-card__name::after');

  it('finds the target the keys must stand above', () => {
    // The control: a scan that found no rule would pass the rest.
    expect(target).toBeGreaterThan(0);
    expect(zOf('.gallery-card__add')).toBeGreaterThan(target ?? Infinity);
  });

  it("puts a look card's Wear and Buy above it", () => {
    expect(zOf('.look-card__key')).toBeGreaterThan(target ?? Infinity);
    const rule = rules.find((each) =>
      each.selectors.includes('.look-card__key'),
    );
    expect(rule?.declarations.get('position')).toBe('relative');
  });
});
