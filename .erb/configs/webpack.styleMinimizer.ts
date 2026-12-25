/**
 * How the window's styles are made small.
 */

import CssMinimizerPlugin from 'css-minimizer-webpack-plugin';

/**
 * EVERY SELECTOR STAYS AS IT WAS WRITTEN. cssnano 7 folds a list that begins
 * alike into one `:is()`, and gets it wrong where an arm keeps a combinator:
 * `.a > .b > .c, .a > .d > .e` came out as `.a > :is(.b > .c, .d > .e)`, which
 * asks `.c` to stand in `.a` and in `.b` at once and dresses nothing. Nine
 * rules were lost that way in every build and in none of `pnpm dev`, the
 * readings of Denoise beside a file's analysis among them (2026-12-24).
 *
 * cssnano mends it in 8.0.1 (its #1786): the switch may go when that comes in,
 * if the window still opens its pages as fast. A selector whose last part is
 * an `:is()` names nothing the browser can file it by, and is tried on every
 * element there is.
 */
const AS_WRITTEN = {
  preset: ['default', { minifySelectors: { convertToIs: false } }],
};

/**
 * Every letter past Latin-1 as an escape, which a rule reads as the letter:
 * the browser keeps a sheet's whole text for as long as the window lives, and
 * a star and a dot had 2.5 million letters kept as 5 MB.
 *
 * Runs in a minifier's own thread, so it uses nothing from around it.
 */
const inLatinLetters = async (
  input: Record<string, string | Buffer>,
): Promise<{ code: string }> => ({
  code: Object.values(input)
    .join('')
    .replace(
      /[^\u{0}-\u{ff}]/gu,
      (letter) => `\\${letter.codePointAt(0)?.toString(16)} `,
    ),
});

// One kind of options for each of the two: left out, the plugin's types take
// the pair for a single minifier.
type TMinifiers = [Record<string, unknown>, Record<string, unknown>];

/** One after the other, each with its own options. */
export const STYLE_MINIFIERS: CssMinimizerPlugin.BasePluginOptions &
  CssMinimizerPlugin.DefinedDefaultMinimizerAndOptions<TMinifiers> = {
  minify: [CssMinimizerPlugin.cssnanoMinify, inLatinLetters],
  minimizerOptions: [AS_WRITTEN, {}],
};

const styleMinimizer = () =>
  new CssMinimizerPlugin<TMinifiers>(STYLE_MINIFIERS);

export default styleMinimizer;
