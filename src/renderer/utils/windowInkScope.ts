/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A DRAWING OF THE WINDOW IN COLOURS IT IS NOT WEARING.
 *
 * Every look reads the window's colours as it draws - the root's tokens
 * through `readSurface`, the stops through `getRainbowStops` - so a look
 * drawn while a scene lends the window its colours comes out in the
 * scene's. The look picker's standard looks must not: picked, they put the
 * window back in its own colours, and a tile is a picture of what the pick
 * gives (`useStandardLookInk`). Inside `inWindowInk` both readers answer
 * from the scope instead of the root; a token the scope does not name is
 * still read from the root.
 *
 * Synchronous on purpose: the scope stands for the length of one call and
 * no longer, so a drawing of the graph in the same frame reads the root as
 * before. Imports nothing, so the readers can import it.
 */

export interface IWindowInkScope {
  /** Tokens as the root would carry them (`windowTokensFor`). */
  tokens: Readonly<Record<string, string>>;
  /**
   * The seven stops, worn for this side of the Brightness; the window's own
   * for what draws in none of them.
   */
  stops?: readonly string[];
  /** The side of the scope, where it is not the window's: true for a light one. */
  isLight?: boolean;
  /** Where in the page these colours are worn, for what only a style can resolve. */
  host?: Element;
  /** All of the above as text, for what names a picture by its colours. */
  key: string;
}

let current: IWindowInkScope | undefined;

/** `read()`, with the window's colours answered from `scope` while it runs. */
export const inWindowInk = <T>(
  scope: IWindowInkScope | undefined,
  read: () => T,
): T => {
  if (!scope) {
    return read();
  }
  const outer = current;
  current = scope;
  try {
    return read();
  } finally {
    current = outer;
  }
};

/** A token's colour in the scope being drawn in, if it names one. */
export const scopedWindowToken = (name: string): string | undefined =>
  current?.tokens[name];

/** The scope being drawn in, if one is. */
export const windowInkScope = (): IWindowInkScope | undefined => current;

/** The stops of the scope being drawn in, if one is. */
export const scopedRainbowStops = (): readonly string[] | undefined =>
  current?.stops;
