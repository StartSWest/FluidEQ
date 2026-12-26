/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ILookPack } from '../../common/lookPack';
import { parseMemberLookId } from '../../common/memberScenes';
import { isPremiumLookId } from '../../common/scenePacks';
import { packChoice } from '../utils/controlPack';
import { readStored, writeStored } from '../utils/graphStorage';
import { chooseGraphLook, getGraphLookId } from '../utils/graphStyle';
import {
  getKnobDesign,
  KNOB_DESIGNS,
  setKnobDesignInBothWindows,
} from '../utils/knobDesign';
import {
  getSliderHandle,
  setSliderHandleInBothWindows,
  SLIDER_HANDLES,
} from '../utils/sliderHandle';
import { storeLookId } from '../utils/storeGraphLooks';
import {
  getThemeShade,
  getThemeShadeSide,
  setThemeShadeInBothWindows,
  setThemeShadeSide,
} from '../utils/theme';
import { restoreWindowTint, windowTintSnapshot } from '../utils/windowTint';
import { DEFAULT_THEME_COLOURS_KEY } from './defaultThemeKeys';
import { partsToPutOn, tintOf } from './themePutOn';
import { wearInstrument, wornInstrumentId } from './wornInstruments';
import { wearRackSkin, wornRackSkin } from './wornLooks';

/**
 * WHAT A MEMBER CHOSE OVER THE DEFAULT THEME, kept when another theme is
 * made the default (`defaultTheme.ts`). A theme sets every part it brings as
 * it goes on, which is right for one somebody chose and wrong for one that
 * arrived by itself: it took away the Brightness, the Tint and the scene
 * they had set since. A part that still stands as the last default put it on
 * is that theme's, and follows it out; any other is a choice, and stays.
 */

/** The colours the default theme set: all of it known once its file is gone. */
interface IThemeColours {
  id: string;
  shade: number;
  colour?: string;
  second?: string;
}

const coloursOf = (pack: ILookPack): IThemeColours | undefined =>
  pack.theme && {
    id: pack.id,
    shade: pack.theme.shade,
    colour: tintOf(pack)?.tint.toLowerCase(),
    second: pack.theme.tintSecond?.toLowerCase(),
  };

const readColours = (id: string): IThemeColours | undefined => {
  try {
    const kept: unknown = JSON.parse(
      readStored(DEFAULT_THEME_COLOURS_KEY) ?? 'null',
    );
    if (
      typeof kept !== 'object' ||
      kept === null ||
      !('id' in kept) ||
      kept.id !== id ||
      !('shade' in kept) ||
      typeof kept.shade !== 'number'
    ) {
      return undefined;
    }
    const textOf = (value: unknown) =>
      typeof value === 'string' ? value : undefined;
    return {
      id,
      shade: kept.shade,
      colour: 'colour' in kept ? textOf(kept.colour) : undefined,
      second: 'second' in kept ? textOf(kept.second) : undefined,
    };
  } catch {
    // Not a record: as if none had been kept.
    return undefined;
  }
};

/**
 * Keeps the colours the worn default brought, as it brought them: a newer
 * file of the same theme changes no colour already on, and the file itself
 * leaves with the theme.
 */
export const noteDefaultColours = (pack: ILookPack) => {
  const colours = coloursOf(pack);
  if (colours && !readColours(pack.id)) {
    writeStored(DEFAULT_THEME_COLOURS_KEY, JSON.stringify(colours));
  }
};

const isScene = (lookId: string) =>
  isPremiumLookId(lookId) || parseMemberLookId(lookId) !== undefined;

/**
 * Reads what was chosen over the theme `id`, still worn; the answer puts it
 * back over the theme worn since, in the step that one goes on in. `pack`:
 * its file, when it is still here. Without it the stores already draw the
 * slider, the knob and the graph as if it had never been worn, so of those
 * only a scene on the graph can be told for a choice.
 */
export const ownChoicesOver = (id: string, pack: ILookPack | undefined) => {
  const put: (() => void)[] = [];
  const colours = readColours(id) ?? (pack && coloursOf(pack));
  if (colours) {
    const shade = getThemeShade();
    if (shade !== colours.shade) {
      put.push(() => setThemeShadeInBothWindows(shade));
    }
    const own = windowTintSnapshot();
    const isTint =
      own.colour !== colours.colour ||
      (own.colour === undefined && own.tint !== undefined);
    const isSecond = own.secondChoice !== colours.second;
    if (isTint || isSecond) {
      put.push(() => {
        const now = windowTintSnapshot();
        restoreWindowTint({
          ...(isTint ? own : now),
          secondChoice: isSecond ? own.secondChoice : now.secondChoice,
        });
      });
    }
  }
  const graph = getGraphLookId();
  if (pack) {
    const brings = partsToPutOn(pack);
    const slider = getSliderHandle();
    const broughtSlider = pack.controls?.slider
      ? packChoice(id)
      : (SLIDER_HANDLES.find((name) => name === pack.theme?.handle) ??
        SLIDER_HANDLES[0]);
    if (slider !== broughtSlider) {
      put.push(() => setSliderHandleInBothWindows(slider));
    }
    const knob = getKnobDesign();
    const broughtKnob = pack.controls?.knob
      ? packChoice(id)
      : (KNOB_DESIGNS.find((name) => name === pack.theme?.knob) ??
        KNOB_DESIGNS[0]);
    if (knob !== broughtKnob) {
      put.push(() => setKnobDesignInBothWindows(knob));
    }
    const rack = wornRackSkin();
    if (rack !== (pack.rack ? id : undefined)) {
      put.push(() => wearRackSkin(rack));
    }
    (['wave', 'meter'] as const).forEach((instrument) => {
      const worn = wornInstrumentId(instrument);
      if (worn !== (brings.includes(instrument) ? id : undefined)) {
        put.push(() => wearInstrument(instrument, worn));
      }
    });
    if (brings.includes('graph') && graph !== storeLookId(id)) {
      put.push(() => chooseGraphLook(graph));
    }
  }
  if (isScene(graph)) {
    put.push(() => chooseGraphLook(graph));
  }
  return () =>
    setThemeShadeSide(getThemeShadeSide(), {
      alongside: () => put.forEach((each) => each()),
    });
};
