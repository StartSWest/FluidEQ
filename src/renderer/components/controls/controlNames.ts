/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TranslationKey } from 'common/i18n';
import type { TSliderPane } from '../../utils/sliderPane';
import type { TSliderSize } from '../../utils/sliderSize';

/** What each key of the sliders' pane reads (`sliderPane.ts`). */
export const SLIDER_PANE_NAMES: Readonly<Record<TSliderPane, TranslationKey>> =
  {
    pack: 'controls.pane.pack',
    app: 'controls.pane.app',
  };

/** What each size of the sliders' handles is called. */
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
