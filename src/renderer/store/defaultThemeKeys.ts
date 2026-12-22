/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/** Blued Steel, the variation of Chronograph that comes with the app. */
export const DEFAULT_THEME = 'blued-steel';

/**
 * Written the moment the default theme is put on, or found another theme
 * already worn (`defaultTheme.ts`); `removed` once the member takes the
 * default theme off by hand, which a lapsed Plus theme then respects
 * (`letGoOfLostTheme`). A setting: "Reset all settings" forgets it.
 */
export const DEFAULT_THEME_KEY = 'fluideq.windowTheme.default';

/** The default theme last put on, or found: absent for the app's own. */
export const DEFAULT_THEME_ID_KEY = 'fluideq.windowTheme.default.id';

/** The colours the default theme set as it went on (`ownChoices.ts`). */
export const DEFAULT_THEME_COLOURS_KEY = 'fluideq.windowTheme.default.colours';

/**
 * The graph's look last chosen by hand (`chosenGraphLook.ts`). Under the
 * default theme's name because that theme's graph is the only one it is ever
 * asked about, and so that a reset, which puts the theme on again by itself,
 * forgets it with the rest.
 */
export const DEFAULT_THEME_GRAPH_KEY = 'fluideq.windowTheme.default.graph';

/** The value that says the member took the default theme off themselves. */
export const DEFAULT_THEME_REMOVED = 'removed';
