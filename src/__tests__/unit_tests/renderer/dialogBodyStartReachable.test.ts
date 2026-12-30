/**
 * @jest-environment node
 */
/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A dialog's body scrolls, and what is centred in a box that scrolls overflows
 * both its edges: the part above the top is not scrolled to by anything. The
 * sign-in page centres its form, the terms open in the same body, and with
 * nobody signed in their first half could not be read. `safe` keeps the
 * centring for what fits and starts at the top what does not. jsdom lays
 * nothing out, so what is held here is the compiled rule, in every sheet.
 *
 * The node environment, because Sass resolves its browser build under jsdom's
 * export conditions and that one cannot read files.
 */

import { readdirSync } from 'fs';
import path from 'path';
import { compile } from 'sass';

const STYLES_DIR = path.join(__dirname, '..', '..', '..', 'renderer', 'styles');

interface IPlacement {
  selector: string;
  value: string;
}

/** Where each rule on a dialog's own body puts its content. */
const bodyPlacements = (css: string): IPlacement[] =>
  [
    ...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{};]+)\{([^{}]*)\}/g),
  ].flatMap(([, selectors, body]) => {
    const values = [
      ...body.matchAll(/(?:align|justify|place)-content:\s*([^;]+)/g),
    ].map(([, value]) => value.trim());
    return selectors
      .split(',')
      .map((selector) => selector.trim())
      .filter((selector) => /\.dialog-frame__body[^\s>+~]*$/.test(selector))
      .flatMap((selector) => values.map((value) => ({ selector, value })));
  });

const cutsItsStart = ({ value }: IPlacement) =>
  /\b(?:center|end|flex-end)\b/.test(value) && !/\bsafe\b/.test(value);

describe('a dialog body taller than its window', () => {
  const placements = readdirSync(STYLES_DIR)
    .filter((name) => name.endsWith('.scss') && !name.startsWith('_'))
    .flatMap((name) =>
      bodyPlacements(
        compile(path.join(STYLES_DIR, name), {
          loadPaths: [STYLES_DIR],
          quietDeps: true,
        }).css,
      ),
    );

  it('can be scrolled to its beginning', () => {
    expect(placements.filter(cutsItsStart)).toEqual([]);
  });

  // The controls: the sign-in page's rule is among those read, and the rule
  // it had is one this refuses.
  it('still has the sign-in form in the middle, and refuses the bare rule', () => {
    expect(placements).toContainEqual({
      selector: '.account--welcome .dialog-frame__body',
      value: 'safe center',
    });
    expect(
      bodyPlacements(
        '.account--welcome .dialog-frame__body { align-content: center; }',
      ).filter(cutsItsStart),
    ).toHaveLength(1);
  });
});
