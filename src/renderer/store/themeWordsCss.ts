/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ISurface, IThemeRecipe } from '../../common/lookPack';
import {
  MAX_SURFACE_STRENGTH,
  WORD_CONTRAST,
  hexContrast,
  hexLuminance,
  type IWords,
  type TWordSide,
} from '../../common/lookPackWords';
import {
  EDGE_CONTRAST,
  TEXT_CONTRAST,
  edgeOn,
  groundOf,
  inkTokens,
  lumOf,
  over,
  rgbOf,
  textOn,
  type IInkSet,
  type TRgb,
} from '../utils/themeInk';
import { parseCssColour, rgbToLab } from '../utils/oklab';
import { darkInkSet, hueOf, lightInkSet } from '../utils/windowLight';
import { DARK_END_SHADE, themeShadeTokens } from '../utils/themeShade';
import {
  cardShows,
  giveOf,
  lightnessAt,
  strengthAfter,
} from './themeSurfaceGive';

/**
 * THE WINDOW'S WORDS UNDER A THEME THAT WRITES THEM ITSELF, or whose material
 * stands whole under them (`lookPackWords.ts`).
 *
 * The window solves its inks for its own colour at each Brightness
 * (`themeInk.ts`). A theme's are solved the same way, for the window at the
 * theme's own Brightness, and move only as far as they must: to read where the
 * theme lays no material, a menu or a dialog, and to read on each surface at
 * the share its material shows. Asked only for the first, cream words fell to
 * 1.6:1 on a card with a third of a pale texture. Away from that Brightness the
 * material gives way to the window's colour (`themeSurfaceGive.ts`), and the
 * words go back to the window's own with it, by the same share.
 *
 * Over material past a third the fainter marks are solved again too, on the
 * hardest colour in it: a unit beside a value, a field's edge and a disabled
 * word are shares of a colour, fixed for the window's plain ground, and went
 * under two to one on walnut standing whole.
 */

const sideOf = (shade: number): TWordSide =>
  shade > DARK_END_SHADE ? 'light' : 'dark';

/** The window's ground at a Brightness, as its own words are solved on it. */
const groundAt = (shade: number, set: IInkSet): TRgb => {
  const tokens = themeShadeTokens(shade);
  return groundOf(
    tokens['--surface-base'],
    tokens['--surface-panel'],
    set.toward,
  );
};

/**
 * A side's own inks, leaning to the theme's hue as the window's lean to its
 * Tint's: solved without it, walnut's hairlines came out a cold blue.
 */
const inkSetOf = (side: TWordSide, tint: string | undefined): IInkSet => {
  const colour = tint === undefined ? undefined : parseCssColour(tint);
  const lean = colour && hueOf(rgbToLab(colour.rgb));
  return side === 'dark' ? lightInkSet(lean) : darkInkSet(lean);
};

const TOKENS = {
  text: '--text-primary',
  muted: '--text-muted',
  faint: '--text-faint',
} as const;

/** Where one side's window is hardest to write in: the end nearest the other. */
const FAR_END: Record<TWordSide, number> = {
  dark: DARK_END_SHADE,
  light: DARK_END_SHADE + 1,
};

const WINDOW: Record<TWordSide, string> = {
  dark: ":root[data-theme-surfaces]:not([data-window-ink='dark'])",
  light: ":root[data-theme-surfaces][data-window-ink='dark']",
};

/** The worst a surface can hold where it does not say. */
const UNSAID: Record<TWordSide, string> = { dark: '#ffffff', light: '#000000' };

/**
 * What a side's words stand on, over all the theme's surfaces: the window's
 * own ground under each one's hardest colour, at the share of it that shows.
 * A card shows more of its material than its strength (`cardShows`). In the
 * window the theme is not made for, the hardest colour is another one, which
 * nobody measured, and there is only what is left of the material.
 */
const worstGround = (
  theme: Pick<IThemeRecipe, 'surfaces' | 'amp' | 'sides'>,
  side: TWordSide,
  shade: number,
  plain: TRgb,
): TRgb => {
  const isHome = sideOf(shade) === side;
  const given = isHome
    ? 0
    : giveOf(lightnessAt(FAR_END[side]), lightnessAt(shade));
  const under = [theme.surfaces, theme.amp, theme.sides].flatMap((set) =>
    Object.entries(set ?? {}).map(([name, surface]: [string, ISurface]) => {
      // Nothing of its own over the ground: it is the ground.
      const material =
        surface.layers.length === 0
          ? (theme.surfaces?.ground ?? surface)
          : surface;
      const left = strengthAfter(surface.strength, given);
      return over(
        rgbOf(
          (isHome && (surface.hardest ?? material.hardest)) || UNSAID[side],
        ),
        name === 'cards' ? cardShows(left) : left,
        plain,
      );
    }),
  );
  return [plain, ...under].reduce((worst, one) =>
    lumOf(one) > lumOf(worst) === (side === 'dark') ? one : worst,
  );
};

/** One side's three words, each as the body takes it from the root's. */
const wordLines = (
  theme: Pick<IThemeRecipe, 'surfaces' | 'amp' | 'sides'>,
  words: IWords,
  side: TWordSide,
  shade: number,
  set: IInkSet,
): string[] => {
  const isHome = sideOf(shade) === side;
  const ground = groundAt(isHome ? shade : FAR_END[side], set);
  const worst = worstGround(theme, side, shade, ground);
  return (['text', 'muted', 'faint'] as const).map((name) => {
    const token = TOKENS[name];
    const ink = textOn(
      textOn(words[name], ground, TEXT_CONTRAST[token], set.toward),
      worst,
      WORD_CONTRAST,
      set.toward,
    );
    // The other side's words are solved for the whole of it: nothing to give.
    const mixed = isHome
      ? `color-mix(in srgb, var(--outside${token.slice(1)}) calc(100% * var(--theme-surface-give, 0)), ${ink})`
      : ink;
    // A light window's quiet words stay under the ceiling of the theme's own
    // material (`ThemeSurfaceInk.scss`), which this rule stands over.
    return side === 'light' && name !== 'text'
      ? `${token}: oklch(from ${mixed} min(l, var(--theme-ink-ceiling, 1)) c h);`
      : `${token}: ${mixed};`;
  });
};

/** The surfaces that show more of their material than the window's words allow by themselves. */
const wholeSurfaces = (
  theme: Pick<IThemeRecipe, 'surfaces' | 'amp' | 'sides'>,
): (ISurface & { hardest: string })[] =>
  [theme.surfaces, theme.amp, theme.sides]
    .flatMap((set) => Object.values(set ?? {}))
    .filter(
      (surface): surface is ISurface & { hardest: string } =>
        surface.hardest !== undefined &&
        surface.strength > MAX_SURFACE_STRENGTH,
    );

/** The accent as words on `hardest`, no nearer to it than words may be. */
const accentFloor = (hardest: string): number =>
  Math.cbrt(Math.min(1, WORD_CONTRAST * (hexLuminance(hardest) + 0.05) - 0.05));

/** The fainter marks, solved on the hardest colour under them; each only ever clearer. */
const markLines = (hardest: string, set: IInkSet): string[] => {
  const ground = rgbOf(hardest);
  const inks = inkTokens(ground, set.ink, set);
  const share = (
    token:
      '--text-dim-share' | '--field-edge-share' | '--field-edge-hover-share',
  ) => `${token}: max(var(--outside${token.slice(1)}), ${inks[token]});`;
  return [
    `--disabled-opacity: max(var(--outside-disabled-opacity), ${inks['--disabled-opacity']});`,
    share('--text-dim-share'),
    share('--field-edge-share'),
    share('--field-edge-hover-share'),
    ...(Object.keys(EDGE_CONTRAST) as (keyof typeof EDGE_CONTRAST)[]).map(
      (token) => `${token}: ${edgeOn(token, set.edge, ground)};`,
    ),
  ];
};

const MARKS = [
  '--disabled-opacity',
  '--text-dim-share',
  '--field-edge-share',
  '--field-edge-hover-share',
];

/**
 * The rules, or none for a theme that writes no words and shows no more than
 * a third of anything. On two elements, as `ThemeSurfaceInk.scss`: a property
 * cannot be made from itself, so the root names the window's own and the body
 * takes them on.
 */
const themeWordsCss = (
  theme: Pick<IThemeRecipe, 'surfaces' | 'amp' | 'sides' | 'words'> &
    Partial<Pick<IThemeRecipe, 'shade' | 'tint'>>,
): string[] => {
  const { words, shade, tint } = theme;
  const whole = wholeSurfaces(theme);
  if (shade === undefined || (!words && whole.length === 0)) {
    return [];
  }
  const home = sideOf(shade);
  const { ink } = inkSetOf(home, tint);
  // The one its words read worst on, of all that stand whole.
  const hardest = whole
    .map((surface) => surface.hardest)
    .sort((a, b) => hexContrast(ink, a) - hexContrast(ink, b))[0];
  const bodies = (['dark', 'light'] as const).flatMap((side) => {
    const inks = words?.[side];
    const set = inkSetOf(side, tint);
    const lines = [
      ...(inks ? wordLines(theme, inks, side, shade, set) : []),
      ...(hardest !== undefined && side === home
        ? markLines(hardest, set)
        : []),
      ...(hardest !== undefined && side === home && side === 'dark'
        ? [
            `--accent-light: oklch(from var(--outside-accent-light) max(l, ${accentFloor(hardest).toFixed(3)}) c h);`,
          ]
        : []),
    ];
    return lines.length > 0
      ? [`${WINDOW[side]} body { ${lines.join(' ')} }`]
      : [];
  });
  const outside = [
    ...Object.values(TOKENS),
    ...(hardest === undefined ? [] : [...MARKS, '--accent-light']),
  ].map((token) => `--outside${token.slice(1)}: var(${token});`);
  return [`:root[data-theme-surfaces] { ${outside.join(' ')} }`, ...bodies];
};

export default themeWordsCss;
