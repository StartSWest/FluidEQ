/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { useSyncExternalStore } from 'react';
import { readStored, removeStored, writeStored } from './graphStorage';
import { WINDOW_INK_ATTRIBUTE } from './themeInk';
import { tellOnceWritten, writeThenTell } from './windowWrites';
import { setLightWindow } from './windowSide';
import { scopedWindowToken } from './windowInkScope';
import {
  OCEAN_SHADE,
  THEME_SHADE_MIN,
  clampThemeShade,
  isLightShade,
  shadeOfDarkStep,
  themeShadeRule,
} from './themeShade';
import { shadeOnSide, type TShadeSide } from './themeShadeSide';

/**
 * The theme, and what a theme IS here: a set of surface colours.
 *
 * Every pane, block, field, menu and well in the window reads its colour
 * from a custom property on `:root` (see the `:root` block at the head of
 * App.scss). The theme is one number, the slider from Black to a lighter
 * Ocean (`themeShade.ts`), and the properties it sets are written as one rule
 * over that block. Text and the semantic colours are shared — a theme changes
 * what things stand on, not what they say.
 *
 * Half way is the default: what a window with no choice stored opens in — a
 * fresh install, and anybody who never moved the slider — the app and the
 * amp alike (Ivan, 2026-09-28: "brightness default to 50%"). It was Black (0)
 * from 1.6 ("default should be b 0", 2026-09-26, after trying a quarter and
 * a half).
 */
export const THEMES = ['ocean', 'black'] as const;

/**
 * The end of the slider a shade is nearer: what the help's screenshots and
 * the tour's pictures are chosen by, which exist in those two colours only.
 */
export type TTheme = (typeof THEMES)[number];

/** Which window the choice belongs to: the full app, or the amp. */
export type TThemeScope = 'app' | 'player';

/**
 * THE AMP KEEPS ITS OWN (Ivan, 2026-09-22). The full app can be on Black
 * while the amp is on Ocean, because the two are never on screen at once:
 * one window, one theme at a time, and a choice remembered for each.
 *
 * So there is no second set of colours to declare anywhere. The theme is one
 * rule on the document, and the only question is which of the two choices is
 * written there — answered by the mode the window is in.
 *
 * Under the keys the two named themes were kept under: a stored `black` or
 * `ocean` is that theme's place on the slider, so nobody's window changes
 * colour on the update that brought the slider.
 */
const STORAGE_KEY = 'fluideq.theme';
const PLAYER_STORAGE_KEY = 'fluideq.theme.player';
/**
 * Brightness on a new install, in either mode: half way along the dark walk,
 * where 50 stood before the slider ran on into a light window.
 */
export const DEFAULT_SHADE = shadeOfDarkStep(50);

/**
 * The slider's scale, stored beside the choices. A Brightness stored before
 * it ran on into a light window (scale 1) was a place on the dark walk alone,
 * 0 to 100; it is moved onto the dark stretch once, so a window at 100 then -
 * a dark window - opens on the same colours and not on white.
 */
const SCALE_KEY = 'fluideq.themeScale';
const SCALE = '2';

const moveOntoScale = () => {
  if (readStored(SCALE_KEY) === SCALE) {
    return;
  }
  [STORAGE_KEY, PLAYER_STORAGE_KEY].forEach((key) => {
    const stored = readStored(key);
    const value = stored === null ? Number.NaN : Number(stored);
    if (Number.isFinite(value)) {
      writeStored(key, String(shadeOfDarkStep(clampThemeShade(value))));
    }
  });
  writeStored(SCALE_KEY, SCALE);
};

moveOntoScale();

/**
 * A Brightness of each Window colours mode's own, kept from 2026-09-25 until
 * that day's two sliders made the Brightness one (a95a75008); nothing has
 * read it since, and it sat in every window that ever moved one.
 */
removeStored('fluideq.sceneTintBrightness');

const SHADE_OF_THEME: Record<TTheme, number> = {
  black: THEME_SHADE_MIN,
  ocean: OCEAN_SHADE,
};

/**
 * The side of the slider a worn theme keeps the window on
 * (`themeShadeSide.ts`), kept here beside the choices so a launch opens on it
 * from its first frame, before the theme's pack is read: a window stored at
 * 100 under a dark theme would open white and then turn dark.
 */
const SIDE_KEY = 'fluideq.themeShadeSide';
const storedSide = (): TShadeSide => {
  const stored = readStored(SIDE_KEY);
  return stored === 'dark' || stored === 'light' ? stored : 'both';
};
let side = storedSide();

const storedShade = (key: string): number => {
  const stored = readStored(key);
  if (stored === 'black' || stored === 'ocean') {
    return shadeOnSide(SHADE_OF_THEME[stored], side);
  }
  const value = stored === null ? Number.NaN : Number(stored);
  return shadeOnSide(Number.isFinite(value) ? value : DEFAULT_SHADE, side);
};

const listeners = new Set<() => void>();

/** One choice per mode, and which mode the window is in. */
const chosen: Record<TThemeScope, number> = {
  app: storedShade(STORAGE_KEY),
  player: storedShade(PLAYER_STORAGE_KEY),
};
let scope: TThemeScope = 'app';
let current = chosen.app;

const SHADE_ATTRIBUTE = 'data-theme-shade';
let rule: HTMLStyleElement | undefined;

/**
 * Written as a rule for the root element rather than for a wrapper, so the
 * menus and bars portalled to `document.body` — which live outside every
 * React tree — take the theme too. A wrapper would have themed the workspace
 * and left every dropdown in the old colours.
 *
 * A rule and not the root's inline style, because the inline style is the
 * scene tint's: it writes the same properties there, toned from these, and
 * reads these back by taking its own off for a moment (`sceneTintStore.ts`).
 * The attribute says which shade is on, for everything that watches the
 * root for a change of colour (`rootStateOf`, `subscribeRoot`).
 */
const applyShade = (shade: number) => {
  if (!rule) {
    rule = document.createElement('style');
    rule.setAttribute(SHADE_ATTRIBUTE, '');
    document.head.append(rule);
  }
  rule.textContent = themeShadeRule(shade);
  document.documentElement.setAttribute(SHADE_ATTRIBUTE, String(shade));
  // The window's backdrop material is no longer the theme's business. It used
  // to be — black wanted none, because a blur of the desktop under a true
  // black floor made it grey — and the floor is opaque now, so no theme can
  // see one either way. What a material still decides is the shape of the
  // window: without one Windows 11 stops rounding the corners and stops
  // drawing its lit edge, on every theme. See `windowBackdrop.ts`.
};

applyShade(current);
// Which way the window's words run, for the first frame only. From here on
// the window's painter is its one writer (`sceneTintStore.ts`), together with
// the colours it paints: written here on every Brightness step as well, the
// two disagreed for the length of a colour fade, and a drag across the line
// showed light words on white panes.
if (isLightShade(current)) {
  document.documentElement.setAttribute(WINDOW_INK_ATTRIBUTE, 'dark');
  setLightWindow(true);
}

const tellAll = () => listeners.forEach((listener) => listener());
const notify = () => tellOnceWritten(tellAll);

export const getThemeShade = (): number => current;

export const getTheme = (): TTheme =>
  current < OCEAN_SHADE / 2 ? 'black' : 'ocean';

/**
 * The window has become the app or the amp: wear that one's choice.
 *
 * Called by the mode store on every switch. Nothing is written down here —
 * the choice being shown is not a choice being made.
 */
export const applyThemeScope = (next: TThemeScope) => {
  scope = next;
  if (chosen[next] === current) {
    return;
  }
  current = chosen[next];
  applyShade(current);
  notify();
};

const choose = (inScope: TThemeScope, shade: number) => {
  chosen[inScope] = shade;
  writeStored(
    inScope === 'player' ? PLAYER_STORAGE_KEY : STORAGE_KEY,
    String(shade),
  );
};

const wear = (shade: number) => {
  if (shade === current) {
    return;
  }
  current = shade;
  applyShade(shade);
  notify();
};

export const setThemeShade = (next: number) => {
  const shade = shadeOnSide(next, side);
  choose(scope, shade);
  wear(shade);
};

/**
 * A WINDOW THEME DRESSES BOTH WINDOWS (Ivan, 2026-12-13: "each look need to
 * come with the amp version too"). The amp keeps its own choice when one is
 * made in it; a theme worn is the whole look in both, so it is written for
 * the app and the amp alike.
 */
export const setThemeShadeInBothWindows = (next: number) => {
  const shade = shadeOnSide(next, side);
  choose('app', shade);
  choose('player', shade);
  wear(shade);
};

/** Each window's own Brightness as chosen, for whoever keeps both. */
export const themeShadesChosen = (): Record<TThemeScope, number> => ({
  ...chosen,
});

/** Puts each window's own back, held to the side a worn theme keeps to. */
export const restoreThemeShades = (kept: Record<TThemeScope, number>) => {
  choose('app', shadeOnSide(kept.app, side));
  choose('player', shadeOnSide(kept.player, side));
  wear(chosen[scope]);
};

export const getThemeShadeSide = (): TShadeSide => side;

/**
 * How a step a side forces is shown: at once, until the window's painter
 * gives its cross-fade (`fadeWindow`, `sceneTintStore.ts`), which reads
 * this store and so cannot be read from it.
 */
let stepShade: (update: () => void) => void = (update) => update();
export const stepThemeShadeWith = (next: (update: () => void) => void) => {
  stepShade = next;
};

/**
 * What goes on with the side, held for the step to it while that step is on
 * its way (`setThemeShadeSide`). One list for every step on its way: each
 * wears the choice as it is when it runs, so the first to run brings the
 * window onto the side the last one asked for, and puts all of it on.
 */
let withStep: (() => void)[] | undefined;

const withSide = (put: () => void) => {
  if (withStep) {
    withStep.push(put);
  } else {
    put();
  }
};

const stepToSide = (move: (update: () => void) => void) => {
  const waiting = withStep ?? [];
  withStep = waiting;
  move(() => {
    if (withStep === waiting) {
      withStep = undefined;
    }
    writeThenTell(() => {
      wear(chosen[scope]);
      waiting.splice(0).forEach((put) => put());
    });
  });
};

/**
 * Keeps the window on `next` side of the slider from now on, in both windows
 * as a theme dresses both (`wornLooks.ts`): no Brightness off it can be set,
 * by the slider or by anything else. A choice standing off it moves to the
 * nearest end of it, through `move`, which runs the step: the window's
 * cross-fade where it can (`stepThemeShadeWith`). The step reads the
 * choice when it runs, so a Brightness set between the two is the one worn.
 * `both` lifts the limit and moves nothing.
 *
 * `alongside` is what changes with the side - a worn theme's own grounds -
 * and goes on in the step that brings the Brightness onto it, or at once when
 * no step is on its way (Washi, 2026-12-19: its paper-white panes went on at
 * once while the step to its light side waited for the cross-fade, and for
 * that whole fade - for good on a capture whose clock stood still - every
 * rail's words stood in the dark window's near-white ink on them). A side
 * asked for again while its step is still on its way waits for that step
 * too: the side is already kept, the Brightness is not yet on it.
 *
 * `isStep` makes a step of it on the same side as well, for a theme put on by
 * hand: its materials went on at once and its colours faded in after them.
 */
export const setThemeShadeSide = (
  next: TShadeSide,
  {
    move = stepShade,
    alongside,
    isStep = false,
  }: {
    move?: (update: () => void) => void;
    alongside?: () => void;
    isStep?: boolean;
  } = {},
) => {
  const isNewSide = next !== side;
  if (isNewSide) {
    side = next;
    if (next === 'both') {
      removeStored(SIDE_KEY);
    } else {
      writeStored(SIDE_KEY, next);
    }
    (['app', 'player'] as const).forEach((inScope) => {
      const kept = shadeOnSide(chosen[inScope], side);
      if (kept !== chosen[inScope]) {
        choose(inScope, kept);
      }
    });
    if (chosen[scope] !== current) {
      stepToSide(move);
    }
  }
  if (isStep && !withStep) {
    stepToSide(move);
  }
  writeThenTell(() => {
    if (alongside) {
      withSide(alongside);
    }
    if (isNewSide) {
      // The slider shows the side it keeps to, moved or not.
      notify();
    }
  });
};

/** One of the two named places on the slider: the tour's "try" buttons. */
export const setTheme = (next: TTheme) => setThemeShade(SHADE_OF_THEME[next]);

export const subscribeTheme = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useThemeShade = (): number =>
  useSyncExternalStore(subscribeTheme, getThemeShade, () => DEFAULT_SHADE);

export const useThemeShadeSide = (): TShadeSide =>
  useSyncExternalStore(subscribeTheme, getThemeShadeSide, () => 'both');

export const useTheme = (): TTheme =>
  useSyncExternalStore(subscribeTheme, getTheme, () => 'black');

/** Every token a drawing may ask `readSurface` for. */
export const SURFACE_NAMES = [
  '--surface-base',
  '--surface-panel',
  '--surface-block',
  '--surface-well',
  '--track-well',
  '--accent',
  '--accent-light',
  '--accent-dark',
  '--accent-darker',
  '--active',
  '--dsp-base-curve',
  '--dsp-contrast',
  '--dsp-counter',
  '--dsp-aside',
  '--dsp-output',
  '--dsp-applied',
  '--dsp-sky',
  '--dsp-field',
  '--dsp-spectrum',
  '--dsp-line-end',
  '--text-primary',
  '--text-muted',
  '--text-faint',
  '--edge-tint',
  '--ink',
  '--ink-caution',
  '--meter-well',
  '--meter-well-pulse',
  '--meter-unlit',
  // Not a colour: the share of the accent's light a control's edge is drawn
  // at (`themeInk.ts`), for the Media page's site, which has to be handed
  // the edge as a plain colour.
  '--field-edge-share',
] as const;

export type TSurfaceName = (typeof SURFACE_NAMES)[number];

/**
 * Changes to the stylesheets themselves: one added or removed, or one
 * rewritten in place, as development's hot reload does. Counted by an
 * observer on the head, started with the first read.
 */
let sheetEdits = 0;
let watchingSheets = false;

const watchSheets = () => {
  if (watchingSheets || typeof MutationObserver === 'undefined') {
    return;
  }
  watchingSheets = true;
  new MutationObserver(() => {
    sheetEdits += 1;
  }).observe(document.head, {
    childList: true,
    subtree: true,
    characterData: true,
  });
};

/**
 * Everything the surface properties on `:root` can change with: its theme
 * attribute, its class, its inline style — where a scene's tint writes the
 * surfaces — and the stylesheets that declare them. All of it is read
 * without asking for a style.
 */
const rootStateOf = (root: HTMLElement) =>
  `${root.getAttribute(SHADE_ATTRIBUTE) ?? ''}|${root.className}|${root.getAttribute('style') ?? ''}|${document.styleSheets.length}|${sheetEdits}`;

const surfaces = new Map<TSurfaceName, string>();
let surfacesFor = '';

/**
 * A surface colour as the theme currently paints it, for the drawings.
 *
 * A canvas cannot read the stylesheet, so everything drawn rather than laid
 * out — the pitch lane, the maker's editor, the DSP's phase scope — used to
 * carry the ocean values written out, and went teal on a black theme. The
 * value comes from the same custom property the stylesheets use; the
 * fallback is only for a test DOM with no stylesheet loaded.
 *
 * Asked of the style only when `:root` has changed since the last answer.
 * The drawings ask every frame, and a computed style is only as cheap as the
 * document is clean: with the Studio's meters writing their numbers each
 * frame, every one of those reads made the browser recalculate the whole
 * page's style there and then — 85 recalculations in 90 frames, over half of
 * all the style work the Studio did — before it would have done so once, on
 * its own, at the end of the frame.
 */
export const readSurface = (name: TSurfaceName, fallback: string): string => {
  // A picture of the window in colours it is not wearing (`windowInkScope`).
  const scoped = scopedWindowToken(name);
  if (scoped) {
    return scoped;
  }
  watchSheets();
  const root = document.documentElement;
  const state = rootStateOf(root);
  if (state !== surfacesFor) {
    surfaces.clear();
    surfacesFor = state;
  }
  let value = surfaces.get(name);
  if (value === undefined) {
    value = getComputedStyle(root).getPropertyValue(name).trim();
    surfaces.set(name, value);
  }
  return value || fallback;
};

/** Canvas captions use the same opaque ink as DOM labels in both themes. */
export const readTextInk = (): string => readSurface('--text-faint', '#bfd3e3');

/**
 * Whatever changes the surfaces changes an attribute of `:root` — the theme,
 * a scene's tint, the colours the tint writes inline — so watching those is
 * watching the colours. One observer, shared by everyone asking.
 */
const rootListeners = new Set<() => void>();
let rootObserver: MutationObserver | undefined;

export const subscribeRoot = (listener: () => void) => {
  rootListeners.add(listener);
  if (!rootObserver && typeof MutationObserver !== 'undefined') {
    rootObserver = new MutationObserver(() => {
      rootListeners.forEach((each) => each());
    });
    rootObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: [
        'style',
        'class',
        SHADE_ATTRIBUTE,
        WINDOW_INK_ATTRIBUTE,
        'data-scene-tint',
        // A Store slider worn, and whether its pane is kept (`sliderPane.ts`).
        'data-slider-cap',
        'data-slider-pane',
        // A DSP skin worn, and the side its plate and its glass are
        // (`stageSides.ts`): a graph on one is drawn in that side's inks.
        'data-rack-skin',
        'data-rack-plate-side',
        'data-rack-screen-side',
      ],
    });
  }
  return () => {
    rootListeners.delete(listener);
    if (rootListeners.size === 0) {
      rootObserver?.disconnect();
      rootObserver = undefined;
    }
  };
};

/**
 * A surface as it is painted right now, for something outside the stylesheets
 * that has to follow it — a guest page on the Media tab cannot read this
 * document's custom properties, so it is handed the colour itself. Read after
 * the change has landed on `:root`, never from the tint's wish for it: the
 * tint announces the sky it wants before it has painted the colours.
 */
export const useLiveSurface = (name: TSurfaceName, fallback: string): string =>
  useSyncExternalStore(
    subscribeRoot,
    () => readSurface(name, fallback),
    () => fallback,
  );

/**
 * Whether `:root` carries a class, on the same one observer: the look
 * picker's icons all ask whether Rainbow mode is on, and an observer each
 * was forty of them watching one attribute.
 */
export const useRootHasClass = (name: string): boolean =>
  useSyncExternalStore(
    subscribeRoot,
    () => document.documentElement.classList.contains(name),
    () => false,
  );

const HEX = /^#([0-9a-f]{6})$/i;

/**
 * The same surface with an alpha, for the drawings that paint a wash. The
 * property holds a hex; the canvas API wants a functional colour.
 */
export const readSurfaceAlpha = (
  name: Parameters<typeof readSurface>[0],
  alpha: number,
  fallback: string,
): string => {
  const match = HEX.exec(readSurface(name, fallback));
  if (!match) {
    return fallback;
  }
  const hex = match[1];
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
};

/**
 * The accent as the theme paints it, at an alpha, for the drawings — the
 * EQ's handles and curve on the DSP page, the meter's lit segments, the
 * titlebar wave's glow. Ocean says cyan; a monochrome theme says white, and
 * a drawing that kept cyan written in would be the one thing on screen that
 * had not heard.
 */
export const readAccent = (alpha: number, fallback: string): string =>
  alpha >= 1
    ? readSurface('--accent', fallback)
    : readSurfaceAlpha('--accent', alpha, fallback);

/**
 * The window's strongest ink at an alpha, for what a drawing rules, frames
 * and labels on the window's own ground — the DSP pages' grids, the
 * analyser's scales: white on a dark window, a near-black of its hue on a
 * light one (`--ink`, `themeInk.ts`). Written as white, every one of those
 * vanished on a light window.
 */
export const readInk = (alpha: number): string =>
  readSurfaceAlpha('--ink', alpha, `rgba(255, 255, 255, ${alpha})`);

/**
 * The hairlines' colour at an alpha (`--edge-tint`): the cool white a
 * drawing's rims, ticks and quiet words were written in, and a deep ink on a
 * light window.
 */
export const readEdge = (alpha: number): string =>
  readSurfaceAlpha('--edge-tint', alpha, `rgba(214, 233, 247, ${alpha})`);

export const readAccentLight = (alpha: number, fallback: string): string =>
  alpha >= 1
    ? readSurface('--accent-light', fallback)
    : readSurfaceAlpha('--accent-light', alpha, fallback);

/**
 * The light accent as channels, for a drawing that mixes its own tints — the
 * meter's gas, which wants five shades of one colour and builds them from
 * the channels rather than from five literals.
 */
export const readAccentLightChannels = (
  fallback: [number, number, number],
): [number, number, number] => {
  const match = HEX.exec(readSurface('--accent-light', ''));
  if (!match) {
    return fallback;
  }
  const hex = match[1];
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
};
