/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License version 3 or later.
*/

import { useSyncExternalStore } from 'react';
import type { TranslationKey } from 'common/i18n';
import type { IScenePack } from 'common/scenePacks';
import type { ISceneWindowColours } from 'common/sceneWindowColours';
import { readStored, writeStored } from './graphStorage';
import {
  SCENE_SKY_MEASUREMENT,
  SCENE_TINT_TOKENS,
  lentSkyReach,
  tintThemePalette,
  type ISceneColour,
  type ISceneSky,
} from './sceneTint';
import { DARK_KNEE, darkenSurfaces } from './sceneTintDark';
import { getThemeShade, stepThemeShadeWith, subscribeTheme } from './theme';
import {
  beginCrossing,
  endCrossing,
  openCrossing,
} from '../crossing/liveParts';
import { onceItStands } from '../crossing/standing';
import { tellOnceWritten, writeThenTell } from './windowWrites';
import { setLightWindow } from './windowSide';
import { migrateStopKey } from './sceneDayColours';
import { PAIR_INKS, pairInks } from './pairInks';
import pickedWindow, { type TSurfaceWalk } from './pickedWindow';
import { CODE_INK_TOKENS, codeInkTokens } from './codeInk';
import {
  INK_TOKENS,
  LIGHT_INK,
  WINDOW_INK_ATTRIBUTE,
  groundOf,
  inkTokens,
} from './themeInk';
import { filledFace, labOf } from './windowFill';
import { darkInkSet, inkForSurface } from './windowLight';
import { WINDOW_LABELS } from './windowTokens';
import {
  DARK_END_SHADE,
  THEME_SHADE_MAX,
  darkStepOf,
  isLightShade,
  shadeOfDarkStep,
  themeActiveOf,
  themeInkTokens,
  themeShadeTokens,
} from './themeShade';

/**
 * The window in a Plus visualizer's colour: the switch, what each scene's sky
 * was measured to be, and the one place the root is repainted from.
 *
 * THE TINT IS AN OVERRIDE, NEVER A THEME. It is written inline on the root
 * element, above whichever theme is chosen, and toned from that theme's own
 * values — so Black tinted violet is a violet-black and Ocean tinted violet a
 * violet slate, the theme picker still means what it says, and switching the
 * tint off is removing the overrides, after which the stylesheet is exactly
 * what it was.
 */

// *** The modes ***************************************************************

/**
 * What a scene does to the window: nothing — the theme as it is — its
 * colours, its colours with its elements drifting around the window
 * (`SceneAmbient.tsx`) — Ambient — or all of that with the scene itself
 * behind the window: the Backdrop.
 *
 * The window's surfaces stay flat in every mode. Ambient used to swell the
 * scene's light over the panes once a bar, and the titlebar and the
 * now-playing bar, which stand above that light, then showed as hard edges
 * against the lit middle (Ivan, 2026-11-17: "it makes clear borders against
 * the top and bottom bar"); it was taken out.
 *
 * The Backdrop is no longer anybody's choice in the full app, which has none
 * (Ivan, 2026-11-16: "I didn't like the scene backdrop experiment so remove
 * that"), so the three below are the choice, and `cover` is only what the
 * window is in while the amp holds it (`useIsBackdrop`).
 */
export const SCENE_TINT_MODES = ['off', 'tint', 'pulse', 'cover'] as const;
export type TSceneTintMode = (typeof SCENE_TINT_MODES)[number];

/**
 * The window's colours as they are chosen, in the actions menu (Ivan,
 * 2026-11-16: "color = original so they change the color via app color
 * slider, then we want scene color so they pick those scene colors, then
 * scene colors plus flying things").
 */
export const SCENE_TINT_CHOICES = ['off', 'tint', 'pulse'] as const;
export type TSceneTintChoice = (typeof SCENE_TINT_CHOICES)[number];

/**
 * Whether the window wears the scene's elements: Ambient, and the Backdrop,
 * which is Ambient with the scene behind the window too.
 */
export const isAmbientMode = (mode: TSceneTintMode): boolean =>
  mode === 'pulse' || mode === 'cover';

/** Each mode's name where there is room for it: the graph button's title. */
export const SCENE_TINT_MODE_NAMES: Record<TSceneTintMode, TranslationKey> = {
  off: 'graph.sceneTint.mode.off',
  tint: 'graph.sceneTint.mode.tint',
  pulse: 'graph.sceneTint.mode.pulse',
  cover: 'graph.sceneTint.mode.cover',
};

/**
 * And in a word: the Studio's tiles, 40 pixels wide in its narrowest card,
 * and the graph's menu, on its button and over each choice.
 */
export const SCENE_TINT_MODE_SHORT_NAMES: Record<
  TSceneTintMode,
  TranslationKey
> = {
  off: 'graph.sceneTint.short.off',
  tint: 'graph.sceneTint.short.tint',
  pulse: 'graph.sceneTint.short.pulse',
  cover: 'graph.sceneTint.short.cover',
};

/** What each does to the window, in a line under its name in that menu. */
export const SCENE_TINT_MODE_ABOUT: Record<TSceneTintMode, TranslationKey> = {
  off: 'graph.sceneTint.about.off',
  tint: 'graph.sceneTint.about.tint',
  pulse: 'graph.sceneTint.about.pulse',
  cover: 'graph.sceneTint.about.cover',
};

const isSceneTintChoice = (value: unknown): value is TSceneTintChoice =>
  typeof value === 'string' &&
  (SCENE_TINT_CHOICES as readonly string[]).includes(value);

/** Where the app's choice is kept, and the switch it replaced. */
export const SCENE_TINT_MODE_KEY = 'fluideq.sceneTintMode';
export const SCENE_TINT_LEGACY_KEY = 'fluideq.sceneTint';

/**
 * A remembered mode. It replaced an on/off switch kept under `legacyKey`, and
 * somebody who had turned that off keeps the theme, somebody who had it on
 * keeps the colours: the new mode starts as the old switch left it.
 *
 * A Backdrop chosen when it was a mode is read as Ambient, which is what the
 * Backdrop was besides the scene behind the window. Read so and never
 * written back, so that reading in either order finds the old word.
 */
const createModeSetting = (
  key: string,
  legacyKey: string,
  fallback: TSceneTintChoice,
) => {
  const stored = readStored(key);
  const legacy = readStored(legacyKey);
  let value: TSceneTintChoice = fallback;
  if (stored === 'cover') {
    value = 'pulse';
  } else if (isSceneTintChoice(stored)) {
    value = stored;
  } else if (legacy !== null) {
    value = legacy === 'true' ? 'tint' : 'off';
  }
  const modeListeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next: TSceneTintChoice) => {
      if (next === value) {
        return;
      }
      value = next;
      writeStored(key, next);
      modeListeners.forEach((listener) => listener());
    },
    subscribe: (listener: () => void) => {
      modeListeners.add(listener);
      return () => {
        modeListeners.delete(listener);
      };
    },
  };
};

/**
 * Ambient from the start: the visualizer's colours and elements around the
 * window (Ivan, 2026-09-29: "when the user selects a Plus viz the settings
 * are Backdrop", from when the Backdrop was the full app's too).
 * Choosing a Plus visualizer is choosing how the app looks, and somebody who
 * has just become a member should see everything a scene does without first
 * finding the control that turns it on. Only a profile that never chose
 * starts here — a mode picked before, or the old on/off switch, is kept.
 *
 * The app's choice, in the actions menu. The Studio has its own
 * (`useStudioTintMode`, below), and neither ever sets the other.
 */
const setting = createModeSetting(
  SCENE_TINT_MODE_KEY,
  SCENE_TINT_LEGACY_KEY,
  'pulse',
);

export const setSceneTintMode = (next: TSceneTintChoice) => setting.set(next);
export const useSceneTintMode = (): TSceneTintChoice =>
  useSyncExternalStore(setting.subscribe, setting.get, () => 'off' as const);
export const useSceneTintEnabled = () => useSceneTintMode() !== 'off';

/**
 * THE STUDIO'S OWN CHOICE, independent of the app's (Ivan, 2026-09-27: "the
 * studio options are independent of the global ones, you can't modify the
 * global ones ... you simply have to use the option that is in the global").
 * Theme is the app's own choice, whatever it is — the Studio then claims
 * nothing and the window is what the graph's Window colours make it; the
 * other two are the app's Colours and Ambient with the project on the bench
 * as the scene, while the bench is on screen (`useStudioTint`). Not the
 * app's Backdrop: this page has no graph for a scene to stand behind, and
 * it showed as Ambient here (Ivan, 2026-09-28: "remove backdrop option from
 * studio only").
 *
 * The tiles set the app's mode for a day (09-27, "make studio ambient use
 * same mechanism that we use on EQ and graph"), so picking Theme in the
 * Studio put the whole app on Original. A new key, starting on Ambient: the
 * old `fluideq.studioTintMode` holds whatever an earlier version left there,
 * and following the app is what the Studio did all that day.
 */
// No Theme: the Studio always wears the scene on its bench (Ivan, 2026-11-18: "Theme mode should not be the current Plus viz on the graph", "we should actually remove that", "and the Studio always tints as the scene"). On
// Theme it showed whatever the graph's scene lent the window, which judged
// somebody else's scene inside this one's Studio. A stored 'theme' reads as
// the default.
export const STUDIO_TINT_MODES = ['tint', 'pulse'] as const;
export type TStudioTintMode = (typeof STUDIO_TINT_MODES)[number];

const isStudioTintMode = (value: unknown): value is TStudioTintMode =>
  typeof value === 'string' &&
  (STUDIO_TINT_MODES as readonly string[]).includes(value);

const STUDIO_MODE_KEY = 'fluideq.studioWindowMode';
let studioMode: TStudioTintMode = (() => {
  const stored = readStored(STUDIO_MODE_KEY);
  // Ambient until the member picks another: the Studio is where a scene's
  // colours are judged, and on Theme the window showed none of them (Ivan,
  // 2026-11-18: "Ambient should be selected by default in the Studio").
  return isStudioTintMode(stored) ? stored : 'pulse';
})();
const studioModeListeners = new Set<() => void>();

export const setStudioTintMode = (next: TStudioTintMode) => {
  if (next === studioMode) {
    return;
  }
  studioMode = next;
  writeStored(STUDIO_MODE_KEY, next);
  studioModeListeners.forEach((listener) => listener());
};

const subscribeStudioMode = (listener: () => void) => {
  studioModeListeners.add(listener);
  return () => {
    studioModeListeners.delete(listener);
  };
};

export const useStudioTintMode = () =>
  useSyncExternalStore(
    subscribeStudioMode,
    () => studioMode,
    () => 'pulse' as const,
  );

/** The Studio's project, while it is on the bench and the mode is not Original. */
export interface IStudioTintSource {
  project: string;
  /**
   * The build playing on the stage — a new save is a new build — with its
   * pack. Absent while the project is still loading or cannot play: the
   * Studio still owns the window's colour then, it just has nothing new to
   * measure.
   */
  playing?: { build: string; pack: IScenePack };
}

let studioSource: IStudioTintSource | undefined;
const studioListeners = new Set<() => void>();

/** Where a Studio project's colour is remembered, beside the graph's looks. */
export const studioSkyKey = (project: string) => `studio:${project}`;

/**
 * Set by the Studio while a project is on its bench and the mode lends the
 * window a scene's colours, and cleared the moment the mode is Original, the
 * bench leaves the screen or the Studio closes. While it is set the project
 * wins over the graph's look: somebody looking at their own scene in
 * the Studio is judging that one, whatever the graph happens to be showing —
 * and moving to another project must not pass through the graph's colour on
 * the way.
 */
export const setStudioTintSource = (next: IStudioTintSource | undefined) => {
  if (
    next?.project === studioSource?.project &&
    next?.playing?.build === studioSource?.playing?.build &&
    next?.playing?.pack === studioSource?.playing?.pack
  ) {
    return;
  }
  studioSource = next;
  studioListeners.forEach((listener) => listener());
};

const subscribeStudio = (listener: () => void) => {
  studioListeners.add(listener);
  return () => {
    studioListeners.delete(listener);
  };
};

export const useStudioTintSource = () =>
  useSyncExternalStore(
    subscribeStudio,
    () => studioSource,
    () => undefined,
  );

/**
 * THE AMP HAS NO WINDOW-COLOUR MODES: it is the Backdrop whenever a Plus
 * visualizer is on (Ivan, 2026-10-25: "let's remove colour modes, always
 * backdrop only on the amp ui, don't touch the full app", "so we're always
 * at backdrop for plus viz"). Said by the amp while it holds the window
 * (`MiniPlayer`), and never written down: the app's own choice stays what
 * it was and comes back with the full app.
 */
let ampHoldsWindow = false;
const ampListeners = new Set<() => void>();

export const setAmpHoldsWindow = (next: boolean) => {
  if (next === ampHoldsWindow) {
    return;
  }
  ampHoldsWindow = next;
  ampListeners.forEach((listener) => listener());
};

export const useAmpHoldsWindow = () =>
  useSyncExternalStore(
    (listener) => {
      ampListeners.add(listener);
      return () => {
        ampListeners.delete(listener);
      };
    },
    () => ampHoldsWindow,
    () => false,
  );

/**
 * The mode the window is in now: the Backdrop while the amp holds it, the
 * Studio's own while its project holds the window's colour — its bench on
 * screen and its choice not Theme — and the app's otherwise. What is drawn
 * round the window reads this (the scene's elements, the Studio's own note
 * on them); the app's Window colours menu shows and sets the app's
 * alone.
 */
export const useWindowTintMode = (): TSceneTintMode => {
  const app = useSceneTintMode();
  const studio = useStudioTintMode();
  const source = useStudioTintSource();
  const isAmp = useAmpHoldsWindow();
  if (isAmp) {
    return 'cover';
  }
  return source ? studio : app;
};

// *** What each scene's sky was measured to be ********************************

const SKIES_KEY = 'fluideq.sceneTint.skies';
/**
 * Every Plus look and a Studio's worth of member scenes, each at night and
 * by day (`sceneDayColours.ts`). Past this the one measured longest ago is
 * forgotten; measuring it again is a second of GPU work the next time it is
 * chosen.
 */
const MAX_REMEMBERED_SKIES = 128;

export interface IRememberedSky {
  /** The scene version it was measured from. */
  version: string;
  /** Null for a scene measured and found to have no colour to lend. */
  sky: ISceneSky | null;
}

const isFiniteNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

const isColour = (value: unknown): value is ISceneColour =>
  typeof value === 'object' &&
  value !== null &&
  'lightness' in value &&
  isFiniteNumber(value.lightness) &&
  'chroma' in value &&
  isFiniteNumber(value.chroma) &&
  'hue' in value &&
  isFiniteNumber(value.hue) &&
  'share' in value &&
  isFiniteNumber(value.share);

const isSky = (value: unknown): value is ISceneSky =>
  isColour(value) &&
  'accent' in value &&
  (value.accent === null || isColour(value.accent)) &&
  'active' in value &&
  (value.active === null || isColour(value.active)) &&
  (!('palette' in value) ||
    (Array.isArray(value.palette) && value.palette.every(isColour)));

/**
 * Stored as `{ measurement, rows }`, the rows `[lookId, version, sky]` oldest
 * first, so the order that decides what is forgotten survives a restart.
 *
 * Skies measured under any other `SCENE_SKY_MEASUREMENT` are all dropped.
 * They are keyed by the scene's version, so without it a scene measured once
 * would keep that answer through every later change to how it is measured —
 * which is exactly what happened to the first cut of the accent, whose
 * answers outlived the fix to it in a running window.
 */
const readSkies = (): Map<string, IRememberedSky> => {
  const skies = new Map<string, IRememberedSky>();
  const stored = readStored(SKIES_KEY);
  if (stored === null) {
    return skies;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(stored);
  } catch {
    // A damaged entry costs one measurement per scene, not the switch.
    return skies;
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    !('measurement' in parsed) ||
    parsed.measurement !== SCENE_SKY_MEASUREMENT ||
    !('rows' in parsed) ||
    !Array.isArray(parsed.rows)
  ) {
    return skies;
  }
  parsed.rows.forEach((row: unknown) => {
    if (
      Array.isArray(row) &&
      row.length === 3 &&
      typeof row[0] === 'string' &&
      typeof row[1] === 'string' &&
      (row[2] === null || isSky(row[2]))
    ) {
      // A day's copy kept by the two-point model is the 100 point's.
      skies.set(migrateStopKey(row[0]), { version: row[1], sky: row[2] });
    }
  });
  return skies;
};

let skies: Map<string, IRememberedSky> | undefined;
const skyListeners = new Set<() => void>();

const rememberedSkies = () => {
  skies ??= readSkies();
  return skies;
};

export const recallSceneSky = (lookId: string): IRememberedSky | undefined =>
  rememberedSkies().get(lookId);

export const rememberSceneSky = (
  lookId: string,
  version: string,
  sky: ISceneSky | null,
) => {
  const all = rememberedSkies();
  // Deleted first so it moves to the newest end of the order.
  all.delete(lookId);
  all.set(lookId, { version, sky });
  [...all.keys()]
    .slice(0, Math.max(0, all.size - MAX_REMEMBERED_SKIES))
    .forEach((stale) => all.delete(stale));
  writeStored(
    SKIES_KEY,
    JSON.stringify({
      measurement: SCENE_SKY_MEASUREMENT,
      rows: [...all].map(([id, entry]) => [id, entry.version, entry.sky]),
    }),
  );
  skyListeners.forEach((listener) => listener());
};

const subscribeSkies = (listener: () => void) => {
  skyListeners.add(listener);
  return () => {
    skyListeners.delete(listener);
  };
};

/**
 * `lookId`'s remembered sky, kept up to date: the graph paints it behind a
 * scene that is still loading, and the first time a scene is chosen its
 * measurement usually lands before the graph's own first frame does.
 */
export const useRememberedSceneSky = (lookId: string) =>
  useSyncExternalStore(
    subscribeSkies,
    () => recallSceneSky(lookId)?.sky ?? undefined,
    () => undefined,
  );

// *** Painting ****************************************************************

/**
 * How a sky's colours meet the window's Brightness.
 *
 * - `lent`: the window's own, with no visualizer chosen (`lendSceneSky`). It
 *   fades out toward Black, which is black and grey (`lentSkyReach`).
 * - `held`: a Plus visualizer's, in Colours and Ambient. The whole slider
 *   runs over a shorter walk, from `HELD_SHADE_FLOOR` at 0 to the theme's
 *   light end at 100, evenly. Toned at the Brightness all the way down, a
 *   surface can only carry as much colour as it has light
 *   (`SURFACE_CHROMA_PER_LIGHTNESS`), and at Black the panes came out the
 *   theme's own near-black: Colours and Ambient looked switched off (Ivan,
 *   2026-09-28: "when bringing brightness down it disables the ambient or
 *   color of the visualizer … only on standard viz we do that, but on plus
 *   viz we keep the viz original color when moving the app brightness").
 *   Held at Ocean below Ocean instead, 0 was far too light ("too bright, 0
 *   needs to be darker", "just do normal, no need for keypoint").
 * - `follow`: a Plus visualizer's under the Backdrop, at the Brightness all
 *   the way: there the panes are glass over the picture, and a darker glass
 *   is what keeps their words on a bright scene.
 */
export type TSkyTone = 'lent' | 'held' | 'follow';

/** The sky the window should be in; undefined for the theme as it is. */
let wanted: ISceneSky | undefined;
let wantedTone: TSkyTone = 'follow';
/**
 * Colours somebody named, worn as named (`pickedWindow.ts`) rather than toned
 * from the theme by their hue; `wanted` is then their sky, for what shows the
 * window's colour in a glyph.
 */
let wantedPicked: ISceneWindowColours | undefined;
/** Who walks `wantedPicked`'s surface through the day (`TSurfaceWalk`). */
let wantedWalk: TSurfaceWalk = 'brightness';

/**
 * "ON" IN THE WINDOW'S OWN COLOURS (Ivan, 2026-11-18: "the secondary on
 * elements needs to be the same as the primary unless the user defines it").
 * While the window wears its own colours - a standard look, or a scene on
 * Original - `--active`, what the switches, the ON and ACTIVE pills, the lit
 * marks and the DSP's curves say "on" in, is the second colour where one is
 * given (the Tint's, `windowTint.ts`), and the accent itself where none is:
 * the first colour exactly as the window wears it, solved for its label as
 * the accent is. It was a colour of its own, Lagoon's periwinkle turned to
 * the tint's hue, which nobody had picked: on a dark grey picked as the
 * first colour, every "on" in the window was a slate blue (#526d8b).
 *
 * Undefined while a scene lends the window its colours: then a scene's own
 * glow says "on", as it always has.
 */
export interface IOwnOn {
  /** The second colour, `#rrggbb`, or undefined for the first. */
  second: string | undefined;
}

let wantedOn: IOwnOn | undefined;

const sameOn = (left: IOwnOn | undefined, right: IOwnOn | undefined) =>
  left === right ||
  (left !== undefined && right !== undefined && left.second === right.second);

const samePicked = (
  left: ISceneWindowColours | undefined,
  right: ISceneWindowColours | undefined,
) =>
  left === right ||
  (left !== undefined &&
    right !== undefined &&
    left.surface === right.surface &&
    left.accent === right.accent &&
    left.glow === right.glow);

/**
 * Where a held sky's 0 stands on the theme's walk: the darkest shade at which
 * a scene's colour still reads on the panes as the scene's rather than as
 * black. Chosen on panes toned from Aurora's, Alpine's and Neon City's
 * measured skies at 0, 15, 25, 35, 45 and 75: Aurora's pane is #001309 at 0,
 * which reads as black beside Black's own #0c0e12, and a plain dark green,
 * #001d11 to #002014, from 25 to 35.
 */
const HELD_SHADE_FLOOR = 30;

/** The dark walk's own scale, which `HELD_SHADE_FLOOR` was chosen on. */
const DARK_STEPS = 100;

/**
 * The theme's shade a sky of `tone` is toned against, at `shade`. A held sky
 * walks the dark stretch from `HELD_SHADE_FLOOR` up, measured on the dark
 * walk's own scale; on the light stretch every tone is the shade itself, so
 * the window turns light at the same place on the slider whatever lends it
 * its colour.
 */
export const toneShadeOf = (tone: TSkyTone, shade: number) =>
  tone === 'held' && !isLightShade(shade)
    ? shadeOfDarkStep(
        HELD_SHADE_FLOOR +
          (darkStepOf(shade) / DARK_STEPS) * (DARK_STEPS - HELD_SHADE_FLOOR),
      )
    : shade;

/**
 * Below the knee of the Brightness every surface under a visualizer's colours
 * walks down from the knee's colour to a dark ceiling at 0, keeping its hue
 * and enough colour to be seen (`sceneTintDark.ts`, which says why). It was
 * the floor alone (Ivan, 2026-10-25: "when I move to 0 it gets lost its color
 * when on ambient or color mode"), and the panes stayed light: "even on 0
 * brightness the green is too light on the panels" (2026-11-14).
 */

/**
 * What the root carries now, and the theme's shade it was toned against.
 *
 * A visualizer's colours stand at exactly the theme's lightness for the
 * shade they are toned against, with the scene's hue: the window's
 * Brightness is one slider for every mode and for the Studio too, since it
 * is the theme's (Ivan, 2026-09-25: "in total I want only two options
 * brightness and transparency"), and at 100% Original and Colours are as
 * light as each other (2026-09-26: "when I choose tema is darker than when I
 * choose colores … with same 100% brightness"); below it a held sky stands
 * lighter, so its colour survives (`TSkyTone`). They used to be lifted past
 * the theme by a lift of their own, which is now the theme's light end
 * (`themeShade.ts`). And the Brightness itself, which the floor below
 * `DARK_KNEE` follows step by step where a held sky's shade, rounded,
 * can stand still for two of them.
 */
let painted: {
  sky: ISceneSky | undefined;
  picked: ISceneWindowColours | undefined;
  walk: TSurfaceWalk;
  on: IOwnOn | undefined;
  tone: TSkyTone;
  shade: number;
  brightness: number;
  heldDark: boolean;
} = {
  sky: undefined,
  picked: undefined,
  walk: 'brightness',
  on: undefined,
  tone: 'follow',
  shade: getThemeShade(),
  brightness: getThemeShade(),
  heldDark: false,
};

const wantedListeners = new Set<() => void>();
const tellWanted = () => wantedListeners.forEach((listener) => listener());

const SCENE_TINT_TRANSITION = 'scene-tint';
/**
 * One theme after another: the new window slides in over the old one, from the
 * right, or from the left for the theme before (`ThemeShow.scss`).
 */
export const THEME_SHOW_TRANSITION = 'theme-show';
export const THEME_SHOW_BACK_TRANSITION = 'theme-show-back';
type TWindowSlide =
  typeof THEME_SHOW_TRANSITION | typeof THEME_SHOW_BACK_TRANSITION;

const sameColour = (left: ISceneColour | null, right: ISceneColour | null) =>
  left === right ||
  (left !== null &&
    right !== null &&
    left.hue === right.hue &&
    left.chroma === right.chroma &&
    left.lightness === right.lightness &&
    left.share === right.share);

const sameSky = (left?: ISceneSky, right?: ISceneSky) =>
  left === right ||
  (left !== undefined &&
    right !== undefined &&
    sameColour(left, right) &&
    sameColour(left.accent, right.accent) &&
    sameColour(left.active, right.active));

/**
 * The theme's own values for the tinted tokens at `shade`.
 *
 * Every one the Brightness slider moves is worked out, not read: the slider
 * is `themeShadeTokens`, a table walked in OKLab, and the same table gives
 * the theme's value for any shade straight away. They used to be read off
 * the root, which meant lifting the tint's overrides — they are what the
 * computed style would otherwise answer — reading, and putting them back:
 * a whole style pass of the window of its own, on every step of a Brightness
 * drag with a tint on, which with Rainbow mode on by default is always.
 * Measured on the window's 1,300 elements, that was one of the three style
 * passes a step cost, and the slider moved at 20 frames a second.
 *
 * And `--active`, the colour for "on", which the theme moves only on its
 * light stretch (`themeActiveOf`).
 */
const baseOf = (shade: number) => ({
  '--active': themeActiveOf(shade),
  ...themeShadeTokens(shade),
});

let themeBase: { shade: number; values: Record<string, string> } | undefined;

const readThemeBase = (shade: number) => {
  if (themeBase?.shade !== shade) {
    themeBase = {
      shade,
      values: baseOf(shade),
    };
  }
  return themeBase.values;
};

/**
 * The theme at the knee's shade (`DARK_KNEE`), kept apart from
 * `readThemeBase`: sharing its one slot, every step below the knee would work
 * out both tables again.
 */
let kneeBase: { shade: number; values: Record<string, string> } | undefined;

const readKneeBase = (shade: number) => {
  if (kneeBase?.shade !== shade) {
    kneeBase = {
      shade,
      values: baseOf(shade),
    };
  }
  return kneeBase.values;
};

/**
 * The root, repainted to whatever is wanted at the moment it runs — never to
 * what was wanted when a fade was asked for. A fade's update waits for the
 * old frame to be captured, and a change that lands at once in between would
 * otherwise be painted over by the older one.
 */
/**
 * Every token a paint may write on the root, and takes off when it does not.
 * The labels on the filled accent and "on" are written only beside colours
 * somebody picked (`pickedWindow`, `withOwnOn`); taken off, they are the
 * stylesheet's floor colour again, which is what a sky's toned accent wears.
 */
const PAINTED_TOKENS = [
  ...SCENE_TINT_TOKENS,
  ...WINDOW_LABELS,
  ...INK_TOKENS,
  // Written on a light window alone, so a dark one takes them off.
  ...CODE_INK_TOKENS,
  // Written where the window wears two colours that are not one.
  ...PAIR_INKS,
] as const;

/**
 * Which way the window's ink runs, on `:root` (`WINDOW_INK_ATTRIBUTE`): `dark`
 * on a light window, nothing on a dark one. Written here and nowhere else
 * after the first frame (`theme.ts`), in the same paint as the colours it
 * belongs to, so the two can never disagree - not even for the length of a
 * fade. The Brightness decides it, for the theme, a sky and named colours
 * alike (`pickedWindow.ts`) - but for the amp held dark by the ground its
 * words stand on (`holdWindowDark`).
 */
const showInk = (ink: 'light' | 'dark') => {
  const root = document.documentElement;
  if (ink === 'dark') {
    root.setAttribute(WINDOW_INK_ATTRIBUTE, 'dark');
  } else {
    root.removeAttribute(WINDOW_INK_ATTRIBUTE);
  }
  setLightWindow(ink === 'dark');
};

/**
 * `palette` with every ink solved on the ground it paints (`inkTokens`), not
 * on the theme's: the words stand on these panes. A light window's inks lean
 * to no hue, as nothing else on it does: it stays white so its accent can be
 * seen (Ivan, 2026-11-17, `pickedWindow.ts`). A dark window keeps the
 * shipped light inks, only solved on its own ground.
 */
const withInks = (
  palette: Readonly<Record<string, string>>,
  base: Readonly<Record<string, string>>,
): Record<string, string> => {
  const floor = palette['--surface-base'] ?? base['--surface-base'];
  const pane = palette['--surface-panel'] ?? base['--surface-panel'];
  const accentLight = palette['--accent-light'] ?? base['--accent-light'];
  if (!floor || !pane || !accentLight) {
    return { ...palette };
  }
  const set =
    inkForSurface(pane) === 'dark' ? darkInkSet(undefined) : LIGHT_INK;
  const ground = groundOf(floor, pane, set.toward);
  return {
    ...palette,
    ...inkTokens(ground, accentLight, set),
    ...codeInkTokens(floor, ground, accentLight, set),
  };
};

/** The tokens for `sky` in `tone`, toned from the theme at `shade`. */
const tonedPalette = (
  sky: ISceneSky | undefined,
  tone: TSkyTone,
  shade: number,
  brightness: number,
) => {
  if (!sky) {
    return undefined;
  }
  // A lent sky at Black lends no colour to the surfaces (`lentSkyReach`), and
  // is still painted: left off there, the knobs, the wave, the meter, the
  // arrows and the DSP's curves - which take a scene's colours while
  // `data-scene-tint` says one is lent - jumped to colours of their own
  // between Brightness 1 and 0.
  const reach = tone === 'lent' ? lentSkyReach(shade) : 1;
  const base = readThemeBase(shade);
  const palette = tintThemePalette(base, sky, reach);
  // A visualizer's colours, below the knee: every surface walks down from
  // the knee's colour (`darkenSurfaces`). A lent sky keeps its own walk,
  // which fades the colour out toward Black on purpose (`lentSkyReach`).
  const walked =
    tone !== 'lent' && brightness < DARK_KNEE
      ? darkenSurfaces(
          palette,
          tintThemePalette(
            readKneeBase(toneShadeOf(tone, DARK_KNEE)),
            sky,
            reach,
          ),
          brightness,
        )
      : palette;
  return withInks(walked, base);
};

/**
 * `tokens` with "on" in the window's own colours (`IOwnOn`): the second
 * colour worn as a filled control wears a picked colour on these surfaces
 * (`filledFace`, the accent's own rule), with the label that reads on it, or
 * the accent exactly as `tokens` paint it, with the accent's label. A light
 * window's toned palette leaves the surfaces to the theme, so the floor and
 * panes are the theme's at `shade` there.
 */
const withOwnOn = (
  tokens: Readonly<Record<string, string>>,
  on: IOwnOn,
  shade: number,
  isLight: boolean,
): Record<string, string> => {
  const theme = (token: string): string | undefined =>
    tokens[token] ?? readThemeBase(shade)[token];
  const second = on.second === undefined ? undefined : labOf(on.second);
  const floor = theme('--surface-base');
  const pane = theme('--surface-panel');
  if (second && floor && pane) {
    const face = filledFace(second, {
      floor,
      pane,
      ink: darkInkSet(undefined).ink,
      isLight,
    });
    return { ...tokens, '--active': face.fill, '--on-active': face.label };
  }
  const accent = theme('--accent');
  if (!accent) {
    return { ...tokens };
  }
  // Undefined where the accent wears the stylesheet's floor-coloured label.
  const label = tokens['--on-accent'];
  return label
    ? { ...tokens, '--active': accent, '--on-active': label }
    : { ...tokens, '--active': accent };
};

/**
 * Everything that decides what the window wears: a sky and how it meets the
 * Brightness, colours somebody named and who walks them through the day,
 * and "on" in the window's own colours. `showSky` takes one, and
 * `windowTokensFor` answers what one looks like without wearing it.
 */
export interface IWindowRequest {
  sky: ISceneSky | undefined;
  tone: TSkyTone;
  picked: ISceneWindowColours | undefined;
  walk: TSurfaceWalk;
  on: IOwnOn | undefined;
}

/**
 * The tokens `request` writes on the root at `brightness`; undefined for the
 * theme as it is. The one rule for both the root's paint and every picture
 * of the window in colours it is not wearing (`windowTokensFor`), so the two
 * can never drift apart.
 */
const wornTokens = (
  request: IWindowRequest,
  brightness: number,
): Readonly<Record<string, string>> | undefined => {
  const shade = toneShadeOf(request.tone, brightness);
  const picked =
    request.picked && pickedWindow(request.picked, brightness, request.walk);
  const worn: Readonly<Record<string, string>> | undefined = picked
    ? picked.tokens
    : tonedPalette(request.sky, request.tone, shade, brightness);
  if (!worn) {
    return undefined;
  }
  const isLight = isLightShade(brightness);
  const tokens = request.on
    ? withOwnOn(worn, request.on, shade, isLight)
    : worn;
  const base = readThemeBase(shade);
  return {
    ...tokens,
    ...pairInks(
      tokens['--accent'] ?? base['--accent'],
      tokens['--active'] ?? base['--active'],
      isLight,
    ),
  };
};

/**
 * Every token a paint writes, as the root would carry it if it wore
 * `request` at `brightness`: what the paint writes, and the theme's own
 * value at that Brightness wherever it would write nothing. For drawing a
 * picture of the window in colours it is not wearing yet - a standard look
 * in the look picker while a scene lends the window its colours
 * (`useStandardLookInk`) - from the very rule the paint follows.
 */
export const windowTokensFor = (
  request: IWindowRequest,
  brightness: number,
): Readonly<Record<string, string>> => {
  const shown = wornTokens(request, brightness);
  const theme: Readonly<Record<string, string>> = baseOf(brightness);
  const tokens: Record<string, string> = {};
  PAINTED_TOKENS.forEach((token) => {
    const value = shown?.[token] ?? theme[token];
    if (value) {
      tokens[token] = value;
    }
  });
  return tokens;
};

/**
 * Every token the root would wear on one side of the Brightness, in the
 * colours it is lent now: as it stands on the window's own side, and as the
 * dark window nearest a light one, or the white window of a dark one, on the
 * other. For a DSP skin's plate and screens, which are the side their
 * material is (`store/stageSides.ts`).
 */
export const windowTokensOn = (
  side: 'light' | 'dark',
): Readonly<Record<string, string>> => {
  const own = wornBrightnessOf(getThemeShade());
  const across = side === 'light' ? THEME_SHADE_MAX : DARK_END_SHADE;
  const brightness = isLightShade(own) === (side === 'light') ? own : across;
  return {
    ...baseOf(brightness),
    ...themeInkTokens(brightness),
    ...wornTokens(
      {
        sky: wanted,
        tone: wantedTone,
        picked: wantedPicked,
        walk: wantedWalk,
        on: wantedOn,
      },
      brightness,
    ),
  };
};

/**
 * THE AMP'S GLASS OVER A DARK PICTURE IS A DARK WINDOW, WHATEVER THE
 * BRIGHTNESS (Ivan, 2026-12-11: "fix amp ui text smart detection it needs to
 * be able to detect scenes and transparent to choose white instead").
 *
 * The cause: the side of the window - dark ink on light surfaces, or light
 * ink on dark ones - was chosen from the Brightness alone, and never asked
 * what the amp's words really stand on. Over a scene its panes are the
 * window's white at the share Transparency leaves it; at Transparency 80 over
 * a night sky that is a dark grey, and every word on it was the white
 * window's dark ink at 2:1.
 *
 * So while the amp says its ground is dark (`ampGround.ts`), a light window
 * wears its dark side: every token and the ink's own mark as the top of the
 * dark walk paints them (`DARK_END_SHADE`, the dark window nearest the one
 * chosen), in whatever colours the window is lent. The panes alone keep the
 * colour of the Brightness itself (`OWN_PANE`), so the glass the listener
 * set does not change under the words that turned. The Brightness is still
 * the listener's: the slider, the scene's own daylight and what is stored
 * read it as it is.
 */
let heldDark = false;

/** The panes' colour at the Brightness itself, while the window is held dark. */
const OWN_PANE = '--own-surface-panel';

/** The theme's accent under its own name (`themeShadeRule`). */
const THEME_ACCENT = '--theme-accent';

/** The Brightness the window is painted at: the top of the dark walk, held. */
const wornBrightnessOf = (brightness: number) =>
  heldDark && isLightShade(brightness) ? DARK_END_SHADE : brightness;

/**
 * The root, repainted to whatever is wanted at the moment it runs — never to
 * what was wanted when a fade was asked for. A fade's update waits for the
 * old frame to be captured, and a change that lands at once in between would
 * otherwise be painted over by the older one.
 */
const paint = () => {
  const { style } = document.documentElement;
  const brightness = getThemeShade();
  const worn = wornBrightnessOf(brightness);
  const shade = toneShadeOf(wantedTone, brightness);
  const request: IWindowRequest = {
    sky: wanted,
    tone: wantedTone,
    picked: wantedPicked,
    walk: wantedWalk,
    on: wantedOn,
  };
  const shown = wornTokens(request, worn);
  // Held dark, the theme's own rule on the root is still the light window's
  // (`theme.ts`): every token is written over it, the theme's own at the
  // worn Brightness wherever nothing is lent.
  const under: Readonly<Record<string, string>> | undefined =
    worn === brightness
      ? undefined
      : { ...baseOf(worn), ...themeInkTokens(worn) };
  PAINTED_TOKENS.forEach((token) => {
    const value = shown?.[token] ?? under?.[token];
    if (value) {
      style.setProperty(token, value);
    } else {
      style.removeProperty(token);
    }
  });
  if (under) {
    // The light window's code inks are in the theme's rule, and a dark
    // window declares none: unset, as on any dark window.
    CODE_INK_TOKENS.forEach((token) => {
      if (!shown?.[token]) {
        style.setProperty(token, 'initial');
      }
    });
    const own = wornTokens(request, brightness)?.['--surface-panel'];
    style.setProperty(
      OWN_PANE,
      own ?? themeShadeTokens(brightness)['--surface-panel'],
    );
    style.setProperty(THEME_ACCENT, under['--accent']);
  } else {
    style.removeProperty(OWN_PANE);
    style.removeProperty(THEME_ACCENT);
  }
  showInk(isLightShade(worn) ? 'dark' : 'light');
  // For what keeps a resting look of its own and takes the scene's only while
  // it is lent — the knobs, the titlebar wave, the level meter — without each
  // of them guessing from the tokens.
  document.documentElement.toggleAttribute(
    'data-scene-tint',
    shown !== undefined,
  );
  // And whether it lends two colours or one (`pairInks`), for the drawings a
  // stylesheet colours.
  document.documentElement.toggleAttribute(
    'data-tint-pair',
    shown?.['--dsp-counter'] !== undefined,
  );
  painted = {
    sky: wanted,
    picked: wantedPicked,
    walk: wantedWalk,
    on: wantedOn,
    tone: wantedTone,
    shade,
    brightness,
    heldDark,
  };
};

const needsPaint = () =>
  !sameSky(painted.sky, wanted) ||
  !samePicked(painted.picked, wantedPicked) ||
  painted.walk !== wantedWalk ||
  !sameOn(painted.on, wantedOn) ||
  painted.tone !== wantedTone ||
  painted.heldDark !== heldDark ||
  // The side of the line, with nothing painted too: this paint is the one
  // writer of which way the words run (`showInk`).
  isLightShade(painted.brightness) !== isLightShade(getThemeShade()) ||
  ((wanted !== undefined || wantedPicked !== undefined) &&
    (painted.shade !== toneShadeOf(wantedTone, getThemeShade()) ||
      painted.brightness !== getThemeShade()));

/**
 * Whether the change can cross-fade.
 *
 * As one captured frame fading into the live window on the compositor, never
 * as the colours stepped from script: a custom property on the root is
 * inherited by every element, and measured in this window writing the tinted
 * colours on every frame dropped one frame in ten — the fade itself stuttering
 * with them. A cross-fade drops frames for the page's own drawing when the
 * machine is busy, but the fade does not wait on those frames to move.
 *
 * At once when motion is turned down, when the window is hidden and nothing
 * would be captured, and while a film is on the video tab: it plays in a guest
 * page drawn by another process, and a capture that misses it would blink the
 * film out for the length of the fade.
 */
const canFade = () =>
  'startViewTransition' in document &&
  !document.hidden &&
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
  document.querySelector('webview') === null;

/** The fade on screen, while there is one. */
let fading: ViewTransition | undefined;

/**
 * One fade at a time, each to whatever is wanted when it starts.
 *
 * Starting a view transition while another runs does not queue the new one:
 * the running one skips to its end, which on screen is the window jumping to
 * a colour it was halfway toward. That happened every time two changes came
 * close together — a Studio save landing mid-fade, the auto-cycle moving on.
 * A change during a fade therefore waits for that fade to finish and then
 * fades on from where it landed.
 */
const fadeToWanted = () => {
  if (fading || !needsPaint()) {
    return;
  }
  if (!canFade()) {
    paint();
    return;
  }
  const transition = document.startViewTransition({
    update: paint,
    types: [SCENE_TINT_TRANSITION],
  });
  fading = transition;
  // Rejected when the window refuses the animation — hidden the instant it
  // was asked for — and the update then paints without one.
  transition.ready.catch(() => undefined);
  const fadeOnward = () => {
    fading = undefined;
    fadeToWanted();
  };
  transition.finished.then(fadeOnward, fadeOnward);
};

/** What the window that comes is captured as (`ThemeShow.scss`). */
const COMES = 'theme-comes';

/**
 * The slide stands at its first frame, which is the window before, until the
 * one that comes stands where it is going to stay. Its two halves undo each
 * other at every moment, so they set off by one clock.
 */
const slideOnceItStands = (transition: ViewTransition) => {
  const slide = document
    .getAnimations()
    .filter(
      ({ effect }) =>
        effect instanceof KeyframeEffect &&
        effect.pseudoElement?.includes(COMES),
    );
  slide.forEach((each) => each.pause());
  onceItStands(
    () => {
      const from = document.timeline.currentTime;
      slide.forEach((each) => {
        each.startTime = from;
      });
    },
    () => fading !== transition,
  );
};

/**
 * A change of the window's own Brightness that nobody's hand is on, cross-
 * faded as the window's colours are: a worn theme keeping the window on its
 * side of the slider (`setThemeShadeSide`, `theme.ts`), or the theme show
 * putting its next theme on (`themeShow/showPlayer.ts`). `update` and the
 * paint that follows it are the one step the fade shows, so the words and
 * the grounds change together. At once while another fade runs (this one
 * would cut it short) or where the window cannot fade (`canFade`).
 */
export const fadeWindow = (
  update: () => void,
  slide: TWindowSlide | undefined = undefined,
) => {
  if (fading || !canFade()) {
    update();
    return;
  }
  const { dataset } = document.documentElement;
  if (slide) {
    beginCrossing();
  }
  const transition = document.startViewTransition({
    update: () => {
      if (slide) {
        openCrossing();
        // The window that comes under a name of its own: the slide moves it
        // apart from the one that leaves.
        dataset.themeComes = '';
      }
      // The colours with it, before anybody is told and reads them.
      writeThenTell(() => {
        update();
        if (needsPaint()) {
          paint();
        }
      });
      if (needsPaint()) {
        paint();
      }
    },
    types: slide ? [THEME_SHOW_TRANSITION, slide] : [SCENE_TINT_TRANSITION],
  });
  fading = transition;
  transition.ready.then(
    () => (slide ? slideOnceItStands(transition) : undefined),
    () => undefined,
  );
  const fadeOnward = () => {
    fading = undefined;
    delete dataset.themeComes;
    endCrossing();
    fadeToWanted();
  };
  transition.finished.then(fadeOnward, fadeOnward);
};

stepThemeShadeWith((update) => fadeWindow(update));

/**
 * Put the window in `sky`'s colour, or back in the theme's own for undefined.
 * `fade` cross-fades when the window can; the first paint of a launch should
 * not, since there is no earlier colour to fade from.
 */
const showSky = (
  sky: ISceneSky | undefined,
  tone: TSkyTone,
  fade: boolean,
  picked: ISceneWindowColours | undefined,
  on: IOwnOn | undefined,
  walk: TSurfaceWalk = 'brightness',
) => {
  if (
    !sameSky(sky, wanted) ||
    tone !== wantedTone ||
    !samePicked(picked, wantedPicked) ||
    walk !== wantedWalk
  ) {
    wanted = sky;
    wantedTone = tone;
    wantedPicked = picked;
    wantedWalk = walk;
    tellOnceWritten(tellWanted);
  }
  // Only the paint reads it: nothing that listens for the sky shows "on".
  if (!sameOn(on, wantedOn)) {
    wantedOn = on;
  }
  if (!needsPaint()) {
    return;
  }
  if (fade) {
    fadeToWanted();
  } else {
    paint();
  }
};

/**
 * Hold the window on its dark side, or let it go back to its Brightness
 * (`heldDark`). Painted at once and never faded: the amp calls it in the
 * very commit its panes turn to glass or its ground changes side, and words
 * in the old ink on the new ground for the length of a fade is the fault
 * this exists to end.
 */
export const holdWindowDark = (next: boolean) => {
  if (next === heldDark) {
    return;
  }
  heldDark = next;
  paint();
};

/**
 * A visualizer's own sky: `held` in Colours and Ambient, `follow` under the
 * Backdrop (`TSkyTone`). `on` where the sky is the window's own colours
 * rather than a scene's (`IOwnOn`).
 */
export const showSceneSky = (
  sky: ISceneSky | undefined,
  fade: boolean,
  tone: Exclude<TSkyTone, 'lent'>,
  on?: IOwnOn,
) => showSky(sky, tone, fade, undefined, on);

/**
 * Lend the window `sky` as its own, with no visualizer chosen: toned like a
 * visualizer's, except that it fades out toward Black (`lentSkyReach`), with
 * "on" in the window's own colours (`IOwnOn`).
 */
export const lendSceneSky = (sky: ISceneSky, fade: boolean, on: IOwnOn) =>
  showSky(sky, 'lent', fade, undefined, on);

/**
 * Put the window in `request` as a whole: the window's own colours
 * (`ownWindowRequest`), whose sky, tone and named colours are decided in one
 * place for the paint and for the look picker's pictures alike.
 */
export const showWindowRequest = (request: IWindowRequest, fade: boolean) =>
  showSky(
    request.sky,
    request.tone,
    fade,
    request.picked,
    request.on,
    request.walk,
  );

/**
 * Put the window in colours somebody named - the listener's own for a scene,
 * or the three its pack names - worn as named (`pickedWindow.ts`), light or
 * dark by the Brightness. `sky` is the same colours as a sky, for the glyphs
 * that show the window's colour. `on` where they are the window's own
 * colours rather than a scene's (`IOwnOn`). `walk` says whether the
 * Brightness still walks a dark surface toward black, or a scene's points
 * already do (`TSurfaceWalk`).
 */
export const showWindowColours = (
  colours: ISceneWindowColours,
  sky: ISceneSky | undefined,
  fade: boolean,
  tone: Exclude<TSkyTone, 'lent'>,
  on?: IOwnOn,
  walk: TSurfaceWalk = 'brightness',
) => showSky(sky, tone, fade, colours, on, walk);

/**
 * A Brightness move lands at once, in the same task as the theme's own rule:
 * the slider moves under the pointer, and a cross-fade on every step would be
 * the window lagging behind it. Mid-fade it waits for the fade, which
 * repaints to whatever is wanted when it ends - but never across the line
 * where the words change side. The theme's rule has crossed it already, and
 * waiting left the other side's words on the new grounds for the rest of the
 * fade, for good on a capture whose clock stood still (Washi, 2026-12-19: a
 * light theme put on while a fade ran, its rails' names near-white on paper
 * white). Across it, the paint lands at once, the fade or not.
 *
 * Not deferred to the next frame. Deferred, the theme's rule changed in the
 * input event and the tint's overrides in a frame callback queued behind
 * every drawing's own — and the drawings read the root's colours in between,
 * so each step of a drag paid for the window's whole style twice (1,300
 * elements, measured). Written together, the next read or frame pays once;
 * two steps landing in one frame cost two sets of property writes, which
 * restyle nothing until something reads.
 */
const repaintShade = () => {
  const crossed =
    isLightShade(painted.brightness) !== isLightShade(getThemeShade());
  if ((!fading || crossed) && needsPaint()) {
    paint();
  }
};
subscribeTheme(repaintShade);

const subscribeWanted = (listener: () => void) => {
  wantedListeners.add(listener);
  return () => {
    wantedListeners.delete(listener);
  };
};

/** The sky the window is in or on its way to, read once. */
export const getShownSceneSky = () => wanted;

/** The sky the window is in or on its way to, for the switch's swatch. */
export const useShownSceneSky = () =>
  useSyncExternalStore(
    subscribeWanted,
    () => wanted,
    () => undefined,
  );
