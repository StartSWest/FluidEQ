/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import { lookPackName } from '../../../common/lookPack';
import { ownedLookPack } from '../../store/lookStoreState';
import { packIdOf } from '../../utils/controlPack';
import type { TAppKnob, TKnobDesign } from '../../utils/knobDesign';
import type { TAppHandle, TSliderHandle } from '../../utils/sliderHandle';
import type { TSliderPane } from '../../utils/sliderPane';
import type { TSliderSize } from '../../utils/sliderSize';

/** What the app's own handles are called in the picker, as they always were. */
export const SLIDER_NAMES: Readonly<Record<TAppHandle, TranslationKey>> = {
  round: 'eq.sliders.round',
  rect: 'eq.sliders.rect',
};

export const KNOB_NAMES: Readonly<Record<TAppKnob, TranslationKey>> = {
  classic: 'controls.look.classic',
};

/** What each size of the sliders' handles is called. */
/** What each key of the sliders' pane reads (`sliderPane.ts`). */
export const SLIDER_PANE_NAMES: Readonly<Record<TSliderPane, TranslationKey>> =
  {
    pack: 'controls.pane.pack',
    app: 'controls.pane.app',
  };

export const SLIDER_SIZE_NAMES: Readonly<Record<TSliderSize, TranslationKey>> =
  {
    s: 'controls.size.s',
    m: 'controls.size.m',
    l: 'controls.size.l',
    xl: 'controls.size.xl',
  };

/** What each size's key reads: the letters a label on clothes would. */
export const SLIDER_SIZE_LETTERS: Readonly<Record<TSliderSize, string>> = {
  s: 'S',
  m: 'M',
  l: 'L',
  xl: 'XL',
};

/**
 * What a look is called where it is shown: the app's own by its string, a
 * Store pack's by its own name in the window's language.
 */
export const controlName = (
  look: TSliderHandle | TKnobDesign,
  t: (key: TranslationKey) => string,
  locale: string,
): string => {
  const id = packIdOf(look);
  if (id !== undefined) {
    const pack = ownedLookPack(id);
    return pack ? lookPackName(pack.names, locale) : '';
  }
  if (look === 'classic') {
    return t(KNOB_NAMES.classic);
  }
  return look === 'round' || look === 'rect' ? t(SLIDER_NAMES[look]) : '';
};
