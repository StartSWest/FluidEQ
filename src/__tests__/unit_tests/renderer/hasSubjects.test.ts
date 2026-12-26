/**
 * @jest-environment node
 */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { unnamedSubjects } from '../../../../.erb/scripts/hasSubjects';

/**
 * One rule that goes on from a `:has()` to everything has the browser dress
 * the whole window at every change (`hasSubjects.ts`). `check-styles.ts` runs
 * this over every sheet as it compiles.
 */
describe('what a :has() goes on to', () => {
  it.each([
    '.foot:has(> .key):has(> .chip) > :not(.chip, .key)',
    '.actions:has(> .rename) > :not(.rename)',
    '.box:has(.a) *',
    '.box:has(.a) > .b > :first-child',
    '.box:has(.a) ~ :is(.b, :not(.c))',
    '.windows:has(input:focus-visible) .line svg',
    '.box:has(.a) > :is(.b, div)',
    '.box:has(.a) text:hover',
  ])('is told of %s', (selector) => {
    expect(unnamedSubjects(selector)).toEqual([selector]);
  });

  it.each([
    '.foot:has(> .key):has(> .chip) > .price',
    '.actions:has(> .rename) > :is(.separator, .edit)',
    '.box:has(> :not(.a))',
    '.box:has(.a)::before',
    '.box:has(.a) svg.mark',
    ':scope:has(> body > .player) body',
    '.box:has(.a) [role="menu"]:not(.b)',
    '.box:not(:has(> .a)) > .b:hover',
    '.box > :not(.a)',
  ])('has nothing to say of %s', (selector) => {
    expect(unnamedSubjects(selector)).toEqual([]);
  });

  it('answers for the one of a list that does', () => {
    expect(unnamedSubjects('.a:has(.b) .c, .a:has(.b) > *')).toEqual([
      '.a:has(.b) > *',
    ]);
  });
});
