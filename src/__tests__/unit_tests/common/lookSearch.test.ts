/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { lookMatches, lookQueryWords } from 'common/lookSearch';

// A looks page's search (Ivan, 2026-12-17): by the name shown in the reader's
// language or the English one, every word asked for, accents and case aside.

const STEEL = {
  en: 'Blued Steel',
  es: 'Acero pavonado',
  de: 'Gebläuter Stahl',
};

const matches = (query: string, locale = 'en') =>
  lookMatches(STEEL, lookQueryWords(query), locale);

describe("a looks page's search", () => {
  it('keeps every look for an empty or blank query', () => {
    expect(lookQueryWords('   ')).toEqual([]);
    expect(matches('')).toBe(true);
  });

  it('finds the name in the reader’s language, any case, accents aside', () => {
    expect(matches('acero', 'es')).toBe(true);
    expect(matches('GEBLAUTER', 'de')).toBe(true);
    expect(matches('pavoNADO', 'es')).toBe(true);
  });

  it('finds the English name from any language', () => {
    expect(matches('blued', 'de')).toBe(true);
    expect(matches('steel', 'ja')).toBe(true);
  });

  it('needs every word, in any order', () => {
    expect(matches('steel blued')).toBe(true);
    expect(matches('steel walnut')).toBe(false);
  });

  it('the control: a word in no name is found nowhere', () => {
    expect(matches('walnut', 'es')).toBe(false);
    expect(matches('acero', 'en')).toBe(false);
  });
});
