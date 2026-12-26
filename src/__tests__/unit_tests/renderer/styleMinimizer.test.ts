/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * @jest-environment node
 */

import { STYLE_MINIFIERS } from '../../../../.erb/configs/webpack.styleMinimizer';

/** What a build writes of `css`: each minifier over the last one's words. */
const built = async (
  css: string,
  { minify, minimizerOptions } = STYLE_MINIFIERS,
): Promise<string> => {
  const steps = [minify].flat();
  const options = [minimizerOptions].flat();
  return steps.reduce(async (written, step, at) => {
    const said = await step?.(
      { 'a.css': await written },
      undefined,
      options[at] ?? {},
    );
    return said?.code ?? '';
  }, Promise.resolve(css));
};

// The two readings of Denoise: a list's in the analysis, and the live ones
// that stand beside it.
const READINGS =
  '.stage > .body > .analysis > .stats, .stage > .body > .analysis ~ .live { padding: 0 }';

describe('the styles as a build writes them', () => {
  // The first call reads the whole of cssnano, 22 s of a case's 30 on a busy
  // computer: on a time of its own, and no case pays for it.
  beforeAll(async () => {
    await built('.a{top:0}');
  }, 180000);

  it('keeps every selector whole, whatever a list begins with', async () => {
    expect(await built(READINGS)).toBe(
      '.stage>.body>.analysis>.stats,.stage>.body>.analysis~.live{padding:0}',
    );
  });

  it('is told to: left to itself, cssnano folds them', async () => {
    const folded = await built(READINGS, {
      ...STYLE_MINIFIERS,
      minimizerOptions: [{ preset: 'default' }, {}],
    });
    expect(folded).toContain(':is(');
  });

  it('writes a letter past Latin-1 as its escape', async () => {
    expect(await built('.a::before { content: "\u2605" }')).toBe(
      '.a:before{content:"\\2605 "}',
    );
  });
});
