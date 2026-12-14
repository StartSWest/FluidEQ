/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import {
  LOOK_PACK_PARTS,
  SIDE_NAMES,
  lookPackParts,
  type ILookPack,
  type TLookPackPart,
} from '../../common/lookPack';
import { lookIsTheirs } from '../../common/lookStore';
import { readStored, removeStored, writeStored } from '../utils/graphStorage';
import {
  KNOB_DESIGNS,
  setKnobDesignInBothWindows,
  takeOffKnobDesignWhereWorn,
} from '../utils/knobDesign';
import {
  SLIDER_HANDLES,
  setSliderHandleInBothWindows,
  takeOffSliderHandleWhereWorn,
} from '../utils/sliderHandle';
import { packChoice } from '../utils/controlPack';
import {
  getGraphLookId,
  setGraphLook,
  takeOffStoreGraphLook,
} from '../utils/graphStyle';
import { storeGraphLookOf, storeLookId } from '../utils/storeGraphLooks';
import { getWindowLocale } from '../utils/windowLocale';
import { DEFAULT_SHADE, setThemeShadeInBothWindows } from '../utils/theme';
import { labOf } from '../utils/windowFill';
import { hueOf } from '../utils/windowLight';
import { setWindowTint, setWindowTintColour } from '../utils/windowTint';
import { rackSkinCss, themePlateCss, windowSurfacesCss } from './lookPackCss';
import {
  isLookStorePlusMember,
  isLookStoreSettled,
  listedLook,
  ownedLookPack,
  watchLookStore,
} from './lookStoreState';

/**
 * WHICH OF THE STORE'S LOOKS THE WINDOW WEARS. A rack skin is its pack's id,
 * kept in the window's own storage; it is drawn only while the account has
 * the pack and its signed file is on the computer (`lookStoreState.ts`), and
 * the rack goes back to its bare cards the moment it is not, as it does for
 * somebody signed out. A theme is worn once, when it is chosen: it sets the
 * window's Brightness, its Tint, the controls it names and the graph's look
 * it brings through the same setters the menus use, and wears its own rack
 * skin.
 *
 * THE THEME IS THE WINDOW'S, A DSP SKIN IS A STAGE'S (Ivan, 2026-12-14, shown
 * one plate under the whole rack page in a DSP skin's wood: "those skins are
 * from the window's theme; what I want with DSP is the UI format and possibly
 * a skin inside the DSP's own card", "so it looks like a real device, the
 * actual equaliser or maximizer", "otherwise there is no point in having a
 * DSP skin"). So the plate under the equaliser's and the rack's pages is
 * drawn from the worn theme for as long as it is worn (`drawPlate`), and a
 * DSP skin dresses the stage alone, a device standing on that plate. The
 * skin a theme brings is the theme's own plate: worn with it, the stage lies
 * on the plate with no card of its own, and the root says so
 * (`data-rack-of-theme`).
 */

const RACK_KEY = 'fluideq.rackSkin';
const THEME_KEY = 'fluideq.windowTheme';
/** The parts of the worn theme already put on (`catchUpTheme`). */
const THEME_PARTS_KEY = 'fluideq.windowTheme.parts';
/** Whether the worn theme was bought, as the listing last said (`letGoOfLostTheme`). */
const THEME_BOUGHT_KEY = 'fluideq.windowTheme.bought';
const STYLE_ID = 'look-pack-rack-skin';
const SURFACES_ID = 'look-pack-window-surfaces';
const PLATE_ID = 'look-pack-theme-plate';

let rack = readStored(RACK_KEY) ?? undefined;
let theme = readStored(THEME_KEY) ?? undefined;
let drawn: string | undefined;
const listeners = new Set<() => void>();

const announce = () => listeners.forEach((listener) => listener());

/** The worn skin's sheet on the document, or none: what the root says is what is drawn. */
const drawRack = () => {
  if (typeof document === 'undefined') {
    return;
  }
  const pack = ownedLookPack(rack);
  const recipe = pack?.rack;
  const next = pack && recipe ? `${pack.id}@${pack.version}` : undefined;
  if (next === drawn) {
    return;
  }
  drawn = next;
  const root = document.documentElement;
  let sheet = document.getElementById(STYLE_ID);
  if (!pack || !recipe) {
    sheet?.remove();
    delete root.dataset.rackSkin;
    delete root.dataset.rackFrame;
    return;
  }
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = STYLE_ID;
    document.head.append(sheet);
  }
  // Before the root names it, so a card is never seen with half a skin.
  sheet.textContent = rackSkinCss(recipe, pack.pictures);
  root.dataset.rackSkin = pack.id;
  // Its fittings take the card's side margins only when it has a frame.
  if (recipe.frame) {
    root.dataset.rackFrame = '';
  } else {
    delete root.dataset.rackFrame;
  }
};

let drawnSurfaces: string | undefined;

/**
 * The worn theme's surfaces on the document while the account has it, and
 * none the moment it does not, or another theme or the window's own
 * colours take its place.
 */
const drawThemeSurfaces = () => {
  if (typeof document === 'undefined') {
    return;
  }
  const pack = theme === undefined ? undefined : ownedLookPack(theme);
  // The window's surfaces and the compact player's, one sheet for both.
  const surfaces =
    pack?.theme?.surfaces || pack?.theme?.amp || pack?.theme?.sides
      ? pack.theme
      : undefined;
  const next = pack && surfaces ? `${pack.id}@${pack.version}` : undefined;
  if (next === drawnSurfaces) {
    return;
  }
  drawnSurfaces = next;
  const root = document.documentElement;
  let sheet = document.getElementById(SURFACES_ID);
  if (!pack || !surfaces) {
    sheet?.remove();
    delete root.dataset.themeSurfaces;
    delete root.dataset.themeSides;
    return;
  }
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = SURFACES_ID;
    document.head.append(sheet);
  }
  // Before the root names it, so no surface is seen with half a theme.
  sheet.textContent = windowSurfacesCss(surfaces, pack.pictures);
  root.dataset.themeSurfaces = pack.id;
  // Which side columns stand on a surface of their own (`ThemeSides.scss`):
  // one the theme leaves out stays on the ground, as it always has.
  const sides = SIDE_NAMES.filter((name) => surfaces.sides?.[name]);
  if (sides.length > 0) {
    root.dataset.themeSides = sides.join(' ');
  } else {
    delete root.dataset.themeSides;
  }
};

let drawnPlate: string | undefined;

/**
 * The worn theme's plate on the document while the account has the theme and
 * the theme has a rack recipe to make it of; the window's own colours the
 * moment it does not.
 */
const drawPlate = () => {
  if (typeof document === 'undefined') {
    return;
  }
  const pack = theme === undefined ? undefined : ownedLookPack(theme);
  const recipe = pack?.rack;
  const next = pack && recipe ? `${pack.id}@${pack.version}` : undefined;
  if (next === drawnPlate) {
    return;
  }
  drawnPlate = next;
  const root = document.documentElement;
  let sheet = document.getElementById(PLATE_ID);
  if (!pack || !recipe) {
    sheet?.remove();
    delete root.dataset.themePlate;
    return;
  }
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = PLATE_ID;
    document.head.append(sheet);
  }
  // Before the root names it, so the plate is never seen half dressed.
  sheet.textContent = themePlateCss(recipe, pack.pictures);
  root.dataset.themePlate = pack.id;
};

/**
 * Whether the DSP skin drawn is the drawn theme's own plate, said on the
 * root after either changes: the stage then lies on the plate, where any
 * other skin stands on it as a device of its own (`_dspStageCard.scss`).
 */
const nameOwnSkin = () => {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  const skin = root.dataset.rackSkin;
  if (skin !== undefined && skin === root.dataset.themePlate) {
    root.dataset.rackOfTheme = '';
  } else {
    delete root.dataset.rackOfTheme;
  }
};

const draw = () => {
  drawRack();
  nameOwnSkin();
};

const drawSurfaces = () => {
  drawThemeSurfaces();
  drawPlate();
  nameOwnSkin();
};

watchLookStore(draw);
watchLookStore(drawSurfaces);
draw();
drawSurfaces();

/** Wears a rack skin the account has, or the bare cards. */
export const wearRackSkin = (id: string | undefined) => {
  if (id === rack) {
    return;
  }
  rack = id;
  if (id === undefined) {
    removeStored(RACK_KEY);
  } else {
    writeStored(RACK_KEY, id);
  }
  draw();
  announce();
};

/**
 * The parts a theme puts on once, through the menus' own setters. The rest
 * (its surfaces, the compact player's, a slider's pane) are drawn from the
 * pack for as long as it is worn, so a newer pack shows them by itself.
 */
const PUT_ON: readonly TLookPackPart[] = [
  'colours',
  'knob',
  'slider',
  'graph',
  'rack',
];

const partsToPutOn = (pack: ILookPack): TLookPackPart[] =>
  lookPackParts(pack).filter((part) => PUT_ON.includes(part));

const applyTheme = (pack: ILookPack, parts: readonly TLookPackPart[]) => {
  const recipe = pack.theme;
  if (!recipe) {
    return;
  }
  // Its Brightness, knob and slider in the compact player as well as the
  // app: the theme is the whole look in both windows.
  if (parts.includes('colours')) {
    setThemeShadeInBothWindows(recipe.shade);
    const lab = recipe.tint ? labOf(recipe.tint) : undefined;
    if (recipe.tint && lab) {
      setWindowTintColour(recipe.tint, hueOf(lab));
    }
  }
  // The theme's own knob and slider when it brings them (drawn by the knob
  // and slider packs' drawer, keyed by the theme's id); else the app's own
  // it names.
  const handle = SLIDER_HANDLES.find((name) => name === recipe.handle);
  if (parts.includes('slider') && pack.controls?.slider) {
    setSliderHandleInBothWindows(packChoice(pack.id));
  } else if (parts.includes('slider') && handle) {
    setSliderHandleInBothWindows(handle);
  }
  const knob = KNOB_DESIGNS.find((name) => name === recipe.knob);
  if (parts.includes('knob') && pack.controls?.knob) {
    setKnobDesignInBothWindows(packChoice(pack.id));
  } else if (parts.includes('knob') && knob) {
    setKnobDesignInBothWindows(knob);
  }
  // The graph's look it brings, worn as a graph style pack is: under the
  // theme's id, and when the theme is ever gone (Plus ended, a pack taken
  // back) the graph goes back to the look played before it (`graphStyle.ts`).
  // One this app does not draw leaves the graph as it is.
  if (parts.includes('graph') && storeGraphLookOf(pack, getWindowLocale())) {
    setGraphLook(storeLookId(pack.id));
  }
};

/** The worn theme's parts already put on, or none known (worn before 12-14). */
const readPutOn = (): TLookPackPart[] | undefined => {
  const stored = readStored(THEME_PARTS_KEY);
  if (stored === null) {
    return undefined;
  }
  try {
    const value: unknown = JSON.parse(stored);
    return Array.isArray(value)
      ? LOOK_PACK_PARTS.filter((part) => value.includes(part))
      : undefined;
  } catch {
    // A record that is not one is a theme worn before it was kept.
    return undefined;
  }
};

const writePutOn = (parts: readonly TLookPackPart[]) =>
  writeStored(THEME_PARTS_KEY, JSON.stringify(parts));

/** Keeps whether a theme is the account's for good, while the listing says. */
const noteBought = (id: string) => {
  const listed = listedLook(id);
  if (listed) {
    writeStored(THEME_BOUGHT_KEY, listed.owned ? 'yes' : 'no');
  }
};

/** Wears a window theme the account has: its colours and controls now, its rack skin with them. */
export const wearWindowTheme = (id: string) => {
  const pack = ownedLookPack(id);
  if (!pack?.theme) {
    return;
  }
  const parts = partsToPutOn(pack);
  applyTheme(pack, parts);
  theme = id;
  writeStored(THEME_KEY, id);
  writePutOn(parts);
  noteBought(id);
  drawSurfaces();
  wearRackSkin(pack.rack ? id : undefined);
  announce();
};

/**
 * A part the worn theme brings that it did not bring when it was put on, put
 * on now. A theme is put on once, when it is chosen, so a pack the Store
 * raised later with a new part never showed it: Walnut study worn on 12-13
 * kept the graph's own look after its pack came back with the graph look it
 * brings (Ivan, 2026-12-14: "fix the themes so the include a viz"). Only the
 * new parts: the ones it set before may have been changed by hand since, and
 * those choices stay. A theme worn before this record was kept is taken to
 * have put on everything but its graph look, which no theme had then.
 */
const catchUpTheme = () => {
  const pack = ownedLookPack(theme);
  if (!pack?.theme) {
    return;
  }
  const done =
    readPutOn() ?? partsToPutOn(pack).filter((part) => part !== 'graph');
  const now = partsToPutOn(pack);
  const added = now.filter((part) => !done.includes(part));
  if (added.length === 0) {
    return;
  }
  applyTheme(pack, added);
  writePutOn(
    LOOK_PACK_PARTS.filter((p) => done.includes(p) || added.includes(p)),
  );
  if (added.includes('rack')) {
    wearRackSkin(pack.id);
  }
};

watchLookStore(catchUpTheme);
catchUpTheme();

/** Takes the theme's name off: its colours and controls stay as they are, as any choice would. */
export const forgetWindowTheme = () => {
  if (theme === undefined) {
    return;
  }
  theme = undefined;
  removeStored(THEME_KEY);
  removeStored(THEME_PARTS_KEY);
  removeStored(THEME_BOUGHT_KEY);
  drawSurfaces();
  announce();
};

/**
 * Takes a window theme off by hand (`WornLooksSection`, Ivan, 2026-12-14:
 * "a way to remove the looks ... in the main menu"): its textures, and
 * whatever it put on that is still on: its DSP skin, its knob and slider,
 * its graph look. A part changed since by another choice is that choice now,
 * and stays. The window's Brightness and Tint go back to a first launch's,
 * as the theme set them (Ivan: "so it can be reset and set by themes").
 * In both windows, as it was worn in both (`applyTheme`).
 */
export const takeOffWindowTheme = () => {
  const id = theme;
  if (id === undefined) {
    return;
  }
  forgetWindowTheme();
  setThemeShadeInBothWindows(DEFAULT_SHADE);
  setWindowTint(undefined);
  if (rack === id) {
    wearRackSkin(undefined);
  }
  takeOffSliderHandleWhereWorn(packChoice(id));
  takeOffKnobDesignWhereWorn(packChoice(id));
  if (getGraphLookId() === storeLookId(id)) {
    takeOffStoreGraphLook();
  }
};

/**
 * A worn theme the account no longer has comes off, colours and all (Ivan,
 * 2026-12-14: "if user logout from store or their trial ended go back to
 * default fluideq theme so they dont have access anymore unless the current
 * theme that they had set is theirs since they purchased it"). Its
 * textures already stopped drawing with the pack, but its Brightness and
 * Tint were put on as the window's own settings and stayed: the look went
 * on being worn without Plus.
 *
 * Plus ending (a trial's included) leaves the theme listed and not theirs.
 * Signing out empties the listing, so whether it was bought is what was
 * kept while it was listed: a bought theme stays on, and its textures come
 * back with the account. Nothing happens before the listing is read or
 * while the server cannot be reached: a theme not known then is not gone.
 */
const letGoOfLostTheme = () => {
  if (theme === undefined || !isLookStoreSettled()) {
    return;
  }
  const listed = listedLook(theme);
  if (listed) {
    noteBought(theme);
    if (lookIsTheirs(listed, isLookStorePlusMember(), Date.now())) {
      return;
    }
  } else if (readStored(THEME_BOUGHT_KEY) === 'yes') {
    return;
  }
  takeOffWindowTheme();
};

watchLookStore(letGoOfLostTheme);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

let snapshot = { rack, theme };
const read = () => {
  if (snapshot.rack !== rack || snapshot.theme !== theme) {
    snapshot = { rack, theme };
  }
  return snapshot;
};

/** The rack skin and the window theme worn now, by pack id. */
export const useWornLooks = () => useSyncExternalStore(subscribe, read, read);
