/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { parseMemberLookId } from 'common/memberScenes';
import { isPremiumLookId } from 'common/scenePacks';
import type { IWornChoices } from '../store/wornLooksReport';
import {
  isBundledLook,
  isLookStorePlusMember,
  ownedLookPack,
} from '../store/lookStoreState';
import { wearInstrument } from '../store/wornInstruments';
import {
  wearRackSkin,
  wearWindowTheme,
  type TThemeBy,
} from '../store/wornLooks';
import { isPackChoice, packIdOf } from '../utils/controlPack';
import { chooseGraphLook, setGraphLook } from '../utils/graphStyle';
import { KNOB_DESIGNS, setKnobDesignInBothWindows } from '../utils/knobDesign';
import {
  setSliderHandleInBothWindows,
  SLIDER_HANDLES,
} from '../utils/sliderHandle';
import { isStoreLookId, STORE_LOOK_PREFIX } from '../utils/storeGraphLooks';
import { getThemeShadeSide, setThemeShadeSide } from '../utils/theme';

/** A kept choice as the window's own setters take it: a pack's, or one of the app's names. */
const choiceOf = <T extends string>(names: readonly T[], kept: string) =>
  isPackChoice(kept) ? kept : names.find((name) => name === kept);

/** Nothing to wait for: a part of the app's own, or a look on this computer. */
const isHere = (pack: string | undefined) =>
  pack === undefined || ownedLookPack(pack) !== undefined;

const storeGraphPack = (graph: string) =>
  isStoreLookId(graph) ? graph.slice(STORE_LOOK_PREFIX.length) : undefined;

/** A scene of the gallery, FluidEQ's own or a member's. */
export const isSceneLook = (lookId: string): boolean =>
  isPremiumLookId(lookId) || parseMemberLookId(lookId) !== undefined;

/** The Store looks an outfit wears, each once. */
export const packsOfOutfit = (worn: IWornChoices): string[] => [
  ...new Set(
    [
      worn.theme,
      worn.rack,
      worn.wave,
      worn.meter,
      packIdOf(worn.slider),
      packIdOf(worn.knob),
      storeGraphPack(worn.graph),
    ].filter((id): id is string => id !== undefined),
  ),
];

/**
 * Whether the window wears anything Plus brings: a look that does not come
 * with the app, or a scene. A window in FluidEQ's own looks is nothing to
 * miss, and the week's question shows none.
 */
export const isDressed = (worn: IWornChoices): boolean =>
  isLookStorePlusMember() &&
  (packsOfOutfit(worn).some(
    (id) => ownedLookPack(id) !== undefined && !isBundledLook(id),
  ) ||
    isSceneLook(worn.graph));

/**
 * Puts an outfit back on, once its looks are on this computer: the theme
 * first, which sets every part it brings, then each part as it was, in the
 * same step the theme goes on in (`setThemeShadeSide`), so a knob chosen over
 * the theme's is the one that stays. A scene that could not come leaves the
 * graph as the theme draws it, and a look that could not come leaves its part
 * as it finds it.
 */
export const wearOutfit = (
  worn: IWornChoices,
  isGraphHere: boolean,
  by: TThemeBy = 'hand',
) => {
  const slider = choiceOf(SLIDER_HANDLES, worn.slider);
  const knob = choiceOf(KNOB_DESIGNS, worn.knob);
  if (worn.theme !== undefined) {
    wearWindowTheme(worn.theme, by);
  }
  setThemeShadeSide(getThemeShadeSide(), {
    alongside: () => {
      if (isHere(worn.rack)) {
        wearRackSkin(worn.rack);
      }
      if (isHere(worn.wave)) {
        wearInstrument('wave', worn.wave);
      }
      if (isHere(worn.meter)) {
        wearInstrument('meter', worn.meter);
      }
      if (slider && isHere(packIdOf(slider))) {
        setSliderHandleInBothWindows(slider);
      }
      if (knob && isHere(packIdOf(knob))) {
        setKnobDesignInBothWindows(knob);
      }
      if (isGraphHere && isHere(storeGraphPack(worn.graph))) {
        // The show leaves the graph's wave as the listener set it.
        (by === 'show' ? setGraphLook : chooseGraphLook)(worn.graph);
      }
    },
  });
};
