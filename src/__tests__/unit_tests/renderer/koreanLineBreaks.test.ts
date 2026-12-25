/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Korean breaks a line between its words, in the whole window: the browser's
 * own rule breaks after any letter, and at a 1280px window it cut some 1,700
 * words in two, most of them in Help and What's New. jsdom breaks no lines, so
 * the rule as compiled is held here, and that no other language takes it: the
 * Japanese and Chinese in a paragraph have no spaces to break at.
 */

import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const whole = styleRules(compileStylesheet('App.scss')).filter((rule) =>
  rule.selectors.some((selector) => /^(?:html|:root|body)\b/.test(selector)),
);
const breaking = whole.filter((rule) => rule.declarations.has('word-break'));

describe('a line of Korean', () => {
  it('breaks between words, and inside one only where it cannot fit', () => {
    expect(breaking).toHaveLength(1);
    expect(breaking[0].selectors).toEqual(['html:lang(ko)']);
    expect(breaking[0].declarations.get('word-break')).toBe('keep-all');
    expect(breaking[0].declarations.get('overflow-wrap')).toBe('break-word');
  });
});
