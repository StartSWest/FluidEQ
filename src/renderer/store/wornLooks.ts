/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { useSyncExternalStore } from 'react';
import { SIDE_NAMES, type ILookPack } from '../../common/lookPack';
import { lookIsTheirs } from '../../common/lookStore';
import { readStored, removeStored, writeStored } from '../utils/graphStorage';
import {
  DEFAULT_THEME_ID_KEY,
  DEFAULT_THEME_KEY,
  DEFAULT_THEME_REMOVED,
} from './defaultThemeKeys';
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
  chooseGraphLook,
  getGraphLookId,
  setGraphLook,
  showGraphLook,
  takeOffStoreGraphLook,
} from '../utils/graphStyle';
import { drawnStyleOf } from '../utils/drawnStyles';
import { storeGraphLookOf, storeLookId } from '../utils/storeGraphLooks';
import { getWindowLocale } from '../utils/windowLocale';
import {
  DEFAULT_SHADE,
  setThemeShadeInBothWindows,
  setThemeShadeSide,
} from '../utils/theme';
import { shadeSideOf } from '../utils/themeShadeSide';
import {
  clearWindowTintSecondary,
  getWindowTintSecondary,
  setWindowTint,
  setWindowTintColour,
  setWindowTintSecondary,
} from '../utils/windowTint';
import {
  forgetPutOn,
  partsToPutOn,
  readPutOn,
  tintOf,
  writePutOn,
  type TPutOn,
} from './themePutOn';
import { takeOffInstrumentWhereWorn, wearInstrument } from './wornInstruments';
import { rackSkinCss, themePlateCss, windowSurfacesCss } from './lookPackCss';
import {
  STAGE_SHAPE_ATTRIBUTES,
  stageShapeAttributes,
} from './lookPackStageCss';
import { drawThemeControls } from './controlsPackSheets';
import drawThemeFrame from './wornFrame';
import drawThemeSheet from './wornSheet';
import drawThemeOrnaments from './wornOrnaments';
import { ornamentsFor, watchSeasonLights } from './seasonLights';
import { piecesFor, watchPlayerPieces } from './playerPieces';
import { wearOwnColoursNow } from '../utils/ownWindowNow';
import drawThemeHand, { watchThemeHand } from '../themeHand/wornHand';
import { takePackPictures } from './packPictureUrls';
import { setStageSides } from './stageSides';
import { wearDevicesOf } from '../device/deviceSource';
import { setWornStageLayout } from './wornStageLayout';
import {
  defaultThemeId,
  isBundledLook,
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
 * skin a theme brings is a skin like any other: its stage is a card too, on
 * the calm pane the rack's page is under a theme ("it should be like in the
 * mic one, with the card inside only", `_dspStageCard.scss`).
 */

const RACK_KEY = 'fluideq.rackSkin';
const THEME_KEY = 'fluideq.windowTheme';
/** Whether the worn theme was bought, as the listing last said (`letGoOfLostTheme`). */
const THEME_BOUGHT_KEY = 'fluideq.windowTheme.bought';
const STYLE_ID = 'look-pack-rack-skin';
const SURFACES_ID = 'look-pack-window-surfaces';
const PLATE_ID = 'look-pack-theme-plate';

let rack = readStored(RACK_KEY) ?? undefined;
let theme = readStored(THEME_KEY) ?? undefined;
let drawn: string | undefined;
/** Gives back the pictures the rack skin's sheet points at. */
let releaseRack: (() => void) | undefined;
const listeners = new Set<() => void>();

const announce = () => listeners.forEach((listener) => listener());

/**
 * Who changed the window's theme: its owner, the theme show
 * (`themeShow/showPlayer.ts`), or the Store (the default theme put on, a
 * theme the account no longer has taken off). The show stands aside for the
 * first and goes on after the third.
 */
export type TThemeBy = 'hand' | 'show' | 'store';
const themeListeners = new Set<(by: TThemeBy) => void>();
const announceTheme = (by: TThemeBy) =>
  themeListeners.forEach((listener) => listener(by));

/** Told each time a theme is put on or taken off, and by whom. */
export const watchWornTheme = (
  listener: (by: TThemeBy) => void,
): (() => void) => {
  themeListeners.add(listener);
  return () => {
    themeListeners.delete(listener);
  };
};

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
    releaseRack?.();
    delete root.dataset.rackSkin;
    delete root.dataset.rackFrame;
    STAGE_SHAPE_ATTRIBUTES.forEach((name) => delete root.dataset[name]);
    setWornStageLayout(undefined);
    wearDevicesOf('rack', undefined);
    setStageSides();
    return;
  }
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = STYLE_ID;
    document.head.append(sheet);
  }
  // Before the root names it, so a card is never seen with half a skin.
  const pictures = takePackPictures(pack);
  sheet.textContent = rackSkinCss(recipe, pictures.urls);
  releaseRack?.();
  releaseRack = pictures.release;
  root.dataset.rackSkin = pack.id;
  // The shapes it chooses, and none left from the skin worn before it.
  const shapes = stageShapeAttributes(recipe);
  STAGE_SHAPE_ATTRIBUTES.forEach((name) => {
    const value = shapes[name];
    if (value === undefined) {
      delete root.dataset[name];
    } else {
      root.dataset[name] = value;
    }
  });
  // How it stands a stage's parts, in the same step as its colours.
  setWornStageLayout(recipe.layout);
  // Or draws each page whole, as a device of its own.
  wearDevicesOf('rack', pack);
  // And the inks its plate and its screens are drawn on in.
  setStageSides(recipe);
  // Its fittings take the card's side margins only when it has a frame.
  if (recipe.frame) {
    root.dataset.rackFrame = '';
  } else {
    delete root.dataset.rackFrame;
  }
};

let drawnSurfaces: string | undefined;
let releaseSurfaces: (() => void) | undefined;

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
    pack?.theme?.surfaces ||
    pack?.theme?.amp ||
    pack?.theme?.sides ||
    pack?.theme?.paper ||
    pack?.theme?.words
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
    releaseSurfaces?.();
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
  const pictures = takePackPictures(pack);
  sheet.textContent = windowSurfacesCss(surfaces, pictures.urls);
  releaseSurfaces?.();
  releaseSurfaces = pictures.release;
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
let releasePlate: (() => void) | undefined;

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
    releasePlate?.();
    delete root.dataset.themePlate;
    return;
  }
  if (!sheet) {
    sheet = document.createElement('style');
    sheet.id = PLATE_ID;
    document.head.append(sheet);
  }
  // Before the root names it, so the plate is never seen half dressed.
  const pictures = takePackPictures(pack);
  sheet.textContent = themePlateCss(recipe, pictures.urls);
  releasePlate?.();
  releasePlate = pictures.release;
  root.dataset.themePlate = pack.id;
};

const drawSurfaces = () => {
  drawThemeSurfaces();
  drawPlate();
  const pack = theme === undefined ? undefined : ownedLookPack(theme);
  drawThemeControls(pack);
  drawThemeFrame(pack);
  drawThemeSheet(pack);
  drawThemeOrnaments(ornamentsFor(pack), piecesFor(pack));
  drawThemeHand(pack);
  // Its own left column, wave and sliders, where it draws them whole.
  wearDevicesOf('theme', pack);
};

// The theme's grounds follow the Store with its side of Brightness
// (`keepShadeSide`), never ahead of it.
watchLookStore(drawRack);
drawRack();
// The lights the default theme wears at Christmas, switched on or off.
watchSeasonLights(drawSurfaces);
// What stands round the compact player and the theme's own letter, likewise.
watchPlayerPieces(drawSurfaces);
watchThemeHand(drawSurfaces);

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
  drawRack();
  announce();
};

/**
 * `putGraphOn` is how its graph look goes on (`graphOnBy`); arriving with a
 * pack's update, it changes the look and leaves the wave as the listener set
 * it.
 */
const applyTheme = (
  pack: ILookPack,
  parts: readonly TPutOn[],
  putGraphOn: (lookId: string) => void,
) => {
  const recipe = pack.theme;
  if (!recipe) {
    return;
  }
  // Its Brightness, knob and slider in the compact player as well as the
  // app: the theme is the whole look in both windows.
  if (parts.includes('colours')) {
    setThemeShadeInBothWindows(recipe.shade);
  }
  // Its tint; one with none wears the window's own, not the tint of the
  // theme worn before it.
  const tint = tintOf(pack);
  if (parts.includes('tint') && tint) {
    setWindowTintColour(tint.tint, tint.hue);
  } else if (parts.includes('colours')) {
    setWindowTint(undefined);
  }
  // Its second colour, where its gradients run to; one with none leaves the
  // window's own second colour as it is.
  if (parts.includes('tintSecond') && recipe.tintSecond) {
    setWindowTintSecondary(recipe.tintSecond);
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
  if (
    parts.includes('graph') &&
    (storeGraphLookOf(pack, getWindowLocale()) ||
      drawnStyleOf(pack, getWindowLocale()))
  ) {
    putGraphOn(storeLookId(pack.id));
  }
  // Its wave and meter, worn as their packs are, by the theme's id: when the
  // theme is gone, or not the account's, they draw their own styles again.
  if (parts.includes('wave') && pack.wave) {
    wearInstrument('wave', pack.id);
  }
  if (parts.includes('meter') && pack.meter) {
    wearInstrument('meter', pack.id);
  }
};

/** Keeps whether a theme is the account's for good, while the listing says. */
const noteBought = (id: string) => {
  const listed = listedLook(id);
  if (listed) {
    writeStored(THEME_BOUGHT_KEY, listed.owned ? 'yes' : 'no');
  }
};

/**
 * How a theme's graph look goes on. Chosen with the theme, it is seen, wave
 * and all, and is the member's choice from then on; put on by the app it is
 * seen too, and nobody's; the show changes the look alone.
 */
const graphOnBy = (by: TThemeBy) => {
  if (by === 'show') {
    return setGraphLook;
  }
  return by === 'hand' ? chooseGraphLook : showGraphLook;
};

/**
 * Wears a window theme the account has: its colours and controls now, its
 * rack skin with them. The show changes the graph's look and leaves its wave
 * as the listener set it, as every look the app puts on by itself does.
 */
export const wearWindowTheme = (id: string, by: TThemeBy = 'hand') => {
  const pack = ownedLookPack(id);
  if (!pack?.theme) {
    return;
  }
  const parts = partsToPutOn(pack);
  theme = id;
  writeStored(THEME_KEY, id);
  writePutOn(parts);
  noteBought(id);
  // Its side of Brightness before its Brightness, which stands on it: kept
  // to the side of the theme worn before, it would be cut short. The theme
  // goes on in that same step, grounds and words together
  // (`setThemeShadeSide`); a theme worn since is the one that stays on.
  setThemeShadeSide(shadeSideOf(pack.theme), {
    alongside: () => {
      if (theme !== id) {
        return;
      }
      applyTheme(pack, parts, graphOnBy(by));
      drawSurfaces();
      wearRackSkin(pack.rack ? id : undefined);
      wearOwnColoursNow();
    },
    isStep: by === 'hand',
  });
  announce();
  announceTheme(by);
};

/**
 * A part the worn theme brings that it did not bring when it was put on, put
 * on now. A theme is put on once, when it is chosen, so a pack the Store
 * raised later with a new part never showed it: Walnut study worn on 12-13
 * kept the graph's own look after its pack came back with the graph look it
 * brings (Ivan, 2026-12-14: "fix the themes so the include a viz"). Only the
 * new parts: the ones it set before may have been changed by hand since, and
 * those choices stay. A theme worn before this record was kept is taken to
 * have put on everything but its graph look, which no theme had then. A
 * record kept before the tint was its own entry (12-14, unreleased builds
 * only) lacks it, so the tint goes on once: the worn theme's own.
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
  applyTheme(pack, added, setGraphLook);
  writePutOn([...done, ...added]);
  if (added.includes('rack')) {
    wearRackSkin(pack.id);
  }
};

watchLookStore(catchUpTheme);
catchUpTheme();

/**
 * The worn theme's side of Brightness, kept while it is worn
 * (`setThemeShadeSide`, `theme.ts`): when its pack is read, and when
 * the Store raises it with a side it did not keep before, the window glides
 * to the nearest end of it. Until the pack is read the side kept at the last
 * launch stands (`theme.ts` stores it), so nothing changes on the way in.
 * The theme's grounds are drawn here too, in the step to its side: drawn
 * ahead of it they stood under the other side's words for a whole fade.
 */
const keepShadeSide = () => {
  // No theme, no side: one kept with a theme that is gone by other means
  // (the settings reset) never outlives it.
  if (theme === undefined) {
    setThemeShadeSide('both', { alongside: drawSurfaces });
    return;
  }
  const pack = ownedLookPack(theme);
  if (pack?.theme) {
    setThemeShadeSide(shadeSideOf(pack.theme), { alongside: drawSurfaces });
  } else {
    drawSurfaces();
  }
};

watchLookStore(keepShadeSide);
keepShadeSide();

/** Takes the theme's name off: its colours and controls stay as they are, as any choice would. */
export const forgetWindowTheme = () => {
  if (theme === undefined) {
    return;
  }
  theme = undefined;
  removeStored(THEME_KEY);
  // The whole slider again: the side was the theme's.
  setThemeShadeSide('both');
  forgetPutOn();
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
export const takeOffWindowTheme = (by: TThemeBy = 'hand') => {
  const id = theme;
  if (id === undefined) {
    return;
  }
  // The default theme comes with the app and never lapses, so only the
  // member's own × takes it off: said, so a lapsed Plus theme does not put
  // it back on (`letGoOfLostTheme`). The show only passes through the window
  // without a theme.
  if (by === 'hand' && id === defaultThemeId()) {
    writeStored(DEFAULT_THEME_KEY, DEFAULT_THEME_REMOVED);
  }
  // Its second colour goes with it while it is still the one it brought; one
  // chosen by hand since is that choice now, and stays.
  const second = ownedLookPack(id)?.theme?.tintSecond;
  if (second !== undefined && getWindowTintSecondary() === second) {
    clearWindowTintSecondary();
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
  takeOffInstrumentWhereWorn('wave', id);
  takeOffInstrumentWhereWorn('meter', id);
  wearOwnColoursNow();
  announceTheme(by);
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
  // A theme that comes with the app is everybody's, account or not.
  if (theme === undefined || isBundledLook(theme) || !isLookStoreSettled()) {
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
  // The default until now, with the new one here: `defaultTheme.ts` changes
  // the one for the other, and keeps what the member chose over it.
  if (
    theme === readStored(DEFAULT_THEME_ID_KEY) &&
    theme !== defaultThemeId() &&
    ownedLookPack(defaultThemeId()) !== undefined &&
    readStored(DEFAULT_THEME_KEY) !== DEFAULT_THEME_REMOVED
  ) {
    return;
  }
  takeOffWindowTheme('store');
  // Back to the theme that comes with the app, which is everybody's, not to
  // the window's bare look: a Plus theme let go of left a member who had
  // dressed the window with nothing on it (Ivan, 2026-12-18: "what happens
  // if the user's Plus ends", then "Blued Steel"). Not when the member took
  // Blued Steel off themselves: that choice stands.
  if (
    ownedLookPack(defaultThemeId()) !== undefined &&
    readStored(DEFAULT_THEME_KEY) !== DEFAULT_THEME_REMOVED
  ) {
    wearWindowTheme(defaultThemeId(), 'store');
  }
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

/** The window theme worn now, by pack id, outside React. */
export const wornWindowTheme = (): string | undefined => theme;

/** The rack skin worn now, by pack id, outside React. */
export const wornRackSkin = (): string | undefined => rack;

/** The rack skin and the window theme worn now, by pack id. */
export const useWornLooks = () => useSyncExternalStore(subscribe, read, read);
