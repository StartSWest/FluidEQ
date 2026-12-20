/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * The fonts a world's words are drawn in reach a scene worker as one script,
 * `scene-fonts`, written by the worker build beside the scene workers and the
 * 3D engine, which is where `worldWords.ts` asks for it: a script anywhere
 * else is never found, and every world's words fall back to the system's
 * fonts with nothing to say so.
 */

import path from 'path';
import type { RuleSetRule } from 'webpack';
import { dspWorkletConfig } from '../../../../.erb/configs/webpack.dspWorklet';

describe('the scene-fonts script', () => {
  it('is built beside the 3D engine, from the fonts entry', () => {
    [true, false].forEach((isDevelopment) => {
      const { entry, output } = dspWorkletConfig(isDevelopment);
      const entries = entry as Record<string, string>;
      expect(path.basename(entries['scene-fonts'])).toBe('worldFontsEntry.ts');
      expect(path.dirname(entries['scene-fonts'])).toBe(
        path.dirname(entries['scene-world']),
      );
      // One file name pattern for both, so `./scene-fonts.js` sits where
      // `./scene-world.js` does.
      expect(output?.filename).toBe(
        isDevelopment ? '[name].dev.js' : '[name].js',
      );
    });
  });

  it('carries every font file inside itself, as a data URL', () => {
    const rules = (dspWorkletConfig(false).module?.rules ??
      []) as RuleSetRule[];
    const fonts = rules.filter(
      (rule) => rule.test instanceof RegExp && rule.test.test('x.woff2'),
    );
    expect(fonts).toEqual([expect.objectContaining({ type: 'asset/inline' })]);
    // The control: a TypeScript file is still compiled, not inlined.
    expect(
      rules.find(
        (rule) => rule.test instanceof RegExp && rule.test.test('x.ts'),
      ),
    ).toMatchObject({ use: { loader: 'ts-loader' } });
  });
});
