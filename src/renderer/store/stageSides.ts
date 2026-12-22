/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { IPlate } from '../../common/lookPack';
import type { TStageSide } from '../../common/lookPackStage';
import { windowTokensOn } from '../utils/sceneTintStore';
import {
  readSurface,
  subscribeRoot,
  SURFACE_NAMES,
  type TSurfaceName,
} from '../utils/theme';
import { isLightWindow } from '../utils/windowSide';
import type { IWindowInkScope } from '../utils/windowInkScope';

/**
 * A DSP SKIN'S PLATE AND ITS GLASS, EACH DRAWN ON IN THE INKS THAT READ
 * THERE, WHICHEVER SIDE THE WINDOW IS ON.
 *
 * A stage is drawn in the window's inks: light on a dark window, dark on a
 * light one. A material of its own colour is not the window's. On a valve
 * amplifier's dark glass a light window drew the graph in the colour of its
 * own ground, there and not to be seen; on brushed metal a dark window wrote
 * every dial's figure and the preset's name in near-white. The skin says
 * which side its plate and its glass are (`side`, `screenSide`,
 * `lookPackStage.ts`), and each then wears this very window's colours as
 * that side has them: the tint, the scene and the accent it is lent
 * (`windowTokensOn`).
 *
 * The tokens of both sides are written on the root, as `--side-light-*` and
 * `--side-dark-*`, and the card and its screens take theirs from them
 * (`_dspStageSides.scss`); a canvas reads what reached it (`drawnInkOf`).
 * The stylesheet alone says which boxes are screens, and a skin that states
 * no side has nothing written and nothing changed.
 */

const STYLE_ID = 'fluideq-stage-sides';

/** What the worn skin brings for a dark window and a light one. */
interface IPlates {
  dark: IPlate;
  light: IPlate;
}

let worn: IPlates | undefined;
let written = '';
let unwatch: (() => void) | undefined;
/** What each canvas is drawn in; `null` for one on the window's own side. */
let inks = new WeakMap<Element, IWindowInkScope | null>();

const setSide = (
  name: 'rackPlateSide' | 'rackScreenSide',
  side: TStageSide | undefined,
) => {
  const { dataset } = document.documentElement;
  if (side === undefined) {
    delete dataset[name];
  } else if (dataset[name] !== side) {
    dataset[name] = side;
  }
};

const sideCss = (side: TStageSide) =>
  Object.entries(windowTokensOn(side))
    .map(([name, value]) => `--side-${side}-${name.slice(2)}: ${value};`)
    .join(' ');

const write = () => {
  const stage = worn && (isLightWindow() ? worn.light : worn.dark).stage;
  const plate = stage?.side;
  const glass = stage?.screenSide;
  // What reached a canvas follows more than these tokens (a scene's mark on
  // the root, for one), so it is read again after any change of the root.
  inks = new WeakMap();
  const text =
    plate || glass ? `:root { ${sideCss('light')} ${sideCss('dark')} }` : '';
  if (text !== written) {
    written = text;
    let sheet = document.getElementById(STYLE_ID);
    if (text === '') {
      sheet?.remove();
    } else {
      if (!sheet) {
        sheet = document.createElement('style');
        sheet.id = STYLE_ID;
        document.head.append(sheet);
      }
      sheet.textContent = text;
    }
  }
  // After the tokens they stand for, so no part is seen without them.
  setSide('rackPlateSide', plate);
  setSide('rackScreenSide', glass);
};

/** The worn skin's plates, or none: the skin's drawer's to call (`wornLooks.ts`). */
export const setStageSides = (plates?: IPlates) => {
  worn = plates;
  if (worn) {
    unwatch ??= subscribeRoot(write);
  } else {
    unwatch?.();
    unwatch = undefined;
  }
  write();
};

const readInkOf = (canvas: Element): IWindowInkScope | null => {
  const style = getComputedStyle(canvas);
  const side = style.getPropertyValue('--drawn-on').trim();
  const isLight = side === 'light';
  if (side === '' || isLight === isLightWindow()) {
    return null;
  }
  const tokens: Partial<Record<TSurfaceName, string>> = {};
  SURFACE_NAMES.forEach((name) => {
    const value = style.getPropertyValue(name).trim() || readSurface(name, '');
    if (value) {
      tokens[name] = value;
    }
  });
  return { tokens, isLight, host: canvas, key: `${side}|${written}` };
};

/**
 * The inks a canvas is drawn in, or none where they are the window's own.
 * Read once from the element's style and kept until the root changes: a graph
 * asks on every frame.
 */
export const drawnInkOf = (
  canvas: Element | null | undefined,
): IWindowInkScope | undefined => {
  if (!canvas || written === '') {
    return undefined;
  }
  let ink = inks.get(canvas);
  if (ink === undefined) {
    ink = readInkOf(canvas);
    inks.set(canvas, ink);
  }
  return ink ?? undefined;
};
