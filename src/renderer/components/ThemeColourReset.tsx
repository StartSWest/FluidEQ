/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

interface IThemeColourResetProps {
  /** Whether the window already wears the theme's own value: nothing to go back to. */
  isOwn: boolean;
  /** What it does, with the theme's name ("Back to Saddle leather's brightness"). */
  label: string;
  onRestore: () => void;
}

/**
 * The way back to a worn theme's own Brightness or Tint, beside the slider's
 * name (`WindowLookSection`, `themeOwnColours.ts`). It keeps its place while
 * the window wears the theme's own value, unseen and out of the keyboard's
 * way, so the name beside it never moves when it comes and goes.
 */
const ThemeColourReset = ({
  isOwn,
  label,
  onRestore,
}: IThemeColourResetProps) => (
  <button
    type="button"
    className={`theme-colour-reset${isOwn ? ' is-own' : ''}`}
    disabled={isOwn}
    aria-hidden={isOwn}
    aria-label={label}
    title={label}
    onClick={onRestore}
  >
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3.6 8.6a4.5 4.5 0 1 0 1.5-4" />
      <path d="M3.4 2.4v2.9h2.9" />
    </svg>
  </button>
);

export default ThemeColourReset;
