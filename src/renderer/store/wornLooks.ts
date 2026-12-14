/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import type { ILookPack } from '../../common/lookPack';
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
import { rackSkinCss, windowSurfacesCss } from './lookPackCss';
import { ownedLookPack, watchLookStore } from './lookStoreState';

/**
 * WHICH OF THE STORE'S LOOKS THE WINDOW WEARS. A rack skin is its pack's id,
 * kept in the window's own storage; it is drawn only while the account has
 * the pack and its signed file is on the computer (`lookStoreState.ts`), and
 * the rack goes back to its bare cards the moment it is not, as it does for
 * somebody signed out. A theme is worn once, when it is chosen: it sets the
 * window's Brightness, its Tint, the controls it names and the graph's look
 * it brings through the same setters the menus use, and wears its own rack
 * skin.
 */

const RACK_KEY = 'fluideq.rackSkin';
const THEME_KEY = 'fluideq.windowTheme';
const STYLE_ID = 'look-pack-rack-skin';
const SURFACES_ID = 'look-pack-window-surfaces';

let rack = readStored(RACK_KEY) ?? undefined;
let theme = readStored(THEME_KEY) ?? undefined;
let drawn: string | undefined;
const listeners = new Set<() => void>();

const announce = () => listeners.forEach((listener) => listener());

/** The worn skin's sheet on the document, or none: what the root says is what is drawn. */
const draw = () => {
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
const drawSurfaces = () => {
  if (typeof document === 'undefined') {
    return;
  }
  const pack = theme === undefined ? undefined : ownedLookPack(theme);
  // The window's surfaces and the compact player's, one sheet for both.
  const surfaces =
    pack?.theme?.surfaces || pack?.theme?.amp ? pack.theme : undefined;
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

const applyTheme = (pack: ILookPack) => {
  const recipe = pack.theme;
  if (!recipe) {
    return;
  }
  // Its Brightness, knob and slider in the compact player as well as the
  // app: the theme is the whole look in both windows.
  setThemeShadeInBothWindows(recipe.shade);
  if (recipe.tint) {
    const lab = labOf(recipe.tint);
    if (lab) {
      setWindowTintColour(recipe.tint, hueOf(lab));
    }
  }
  // The theme's own knob and slider when it brings them (drawn by the knob
  // and slider packs' drawer, keyed by the theme's id); else the app's own
  // it names.
  const handle = SLIDER_HANDLES.find((name) => name === recipe.handle);
  if (pack.controls?.slider) {
    setSliderHandleInBothWindows(packChoice(pack.id));
  } else if (handle) {
    setSliderHandleInBothWindows(handle);
  }
  const knob = KNOB_DESIGNS.find((name) => name === recipe.knob);
  if (pack.controls?.knob) {
    setKnobDesignInBothWindows(packChoice(pack.id));
  } else if (knob) {
    setKnobDesignInBothWindows(knob);
  }
  // The graph's look it brings, worn as a graph style pack is: under the
  // theme's id, and when the theme is ever gone (Plus ended, a pack taken
  // back) the graph goes back to the look played before it (`graphStyle.ts`).
  // One this app does not draw leaves the graph as it is.
  if (storeGraphLookOf(pack, getWindowLocale())) {
    setGraphLook(storeLookId(pack.id));
  }
};

/** Wears a window theme the account has: its colours and controls now, its rack skin with them. */
export const wearWindowTheme = (id: string) => {
  const pack = ownedLookPack(id);
  if (!pack?.theme) {
    return;
  }
  applyTheme(pack);
  theme = id;
  writeStored(THEME_KEY, id);
  drawSurfaces();
  wearRackSkin(pack.rack ? id : undefined);
  announce();
};

/** Takes the theme's name off: its colours and controls stay as they are, as any choice would. */
export const forgetWindowTheme = () => {
  if (theme === undefined) {
    return;
  }
  theme = undefined;
  removeStored(THEME_KEY);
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
