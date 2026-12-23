/** @jest-environment node */
/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * A name too long for its place ends in an ellipsis, and keeps the feet of its
 * letters (Ivan, 2026-12-22, "Bass Forge" with its g cut: "make sure fonts
 * don't get cut"). `overflow: hidden` cuts both ways, so no rule that ends a
 * line in an ellipsis may use it: `clip visible` cuts across alone
 * (`truncate`, `_themeMixins.scss`).
 */

import fs from 'fs';
import path from 'path';
import { compileStylesheet, styleRules } from '../../utils/stylesheetRules';

const STYLES = path.join(__dirname, '../../../renderer/styles');
// Partials reach the window through the sheets that use them.
const sheets = fs
  .readdirSync(STYLES)
  .filter((file) => file.endsWith('.scss') && !file.startsWith('_'));
const css = new Map(sheets.map((file) => [file, compileStylesheet(file)]));

const ellipses = sheets.flatMap((file) =>
  styleRules(css.get(file) ?? '')
    .filter((rule) => rule.declarations.get('text-overflow') === 'ellipsis')
    // Words on several lines, cut after the last of them, need the box.
    .filter((rule) => !rule.declarations.has('-webkit-line-clamp'))
    .map((rule) => ({ file, rule })),
);

it('cuts a long name across, never at the feet of its letters', () => {
  // POSITIVE CONTROL: the rules are read at all, the DSP rail's among them.
  expect(ellipses.length).toBeGreaterThan(150);
  expect(
    ellipses.some(({ rule }) =>
      rule.selectors.some((each) => each.includes('.dsp-rail-name')),
    ),
  ).toBe(true);
  expect(
    ellipses
      .filter(({ rule }) =>
        /hidden|auto|scroll/.test(
          `${rule.declarations.get('overflow') ?? ''}${rule.declarations.get('overflow-y') ?? ''}`,
        ),
      )
      .map(({ file, rule }) => `${file}: ${rule.selectors.join(', ')}`),
  ).toEqual([]);
}, 120_000);

it('lets each of them give way in a row, as a hidden box did by itself', () => {
  const stiff = ellipses.filter(
    ({ rule }) =>
      rule.declarations.get('overflow') === 'clip visible' &&
      !rule.declarations.has('min-width'),
  );
  expect(stiff.map(({ rule }) => rule.selectors.join(', '))).toEqual([]);
});
