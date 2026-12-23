/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { FilterTypeEnum } from '../../common/constants';
import type { TranslationKey } from '../../common/i18n/en';
import FILTER_TYPE_NAME_KEYS from '../utils/filterTypeNames';

/**
 * The shapes a curve band can take: the ones the Preset layer writes as the
 * main EQ writes them. No dynamic band and no ear: the layer is static and
 * plays on both ears, which is why the rack's band menu is not offered here.
 *
 * `id` is a theme's device's name for the shape, and the place in this list
 * is the number it is told of a band's (`curveTone.ts`): the devices are
 * drawn by both, so neither changes.
 */
export const CURVE_SHAPES: readonly {
  id: string;
  type: FilterTypeEnum;
  labelKey: TranslationKey;
}[] = [
  { id: 'peak', type: FilterTypeEnum.PK },
  { id: 'lowShelf', type: FilterTypeEnum.LSC },
  { id: 'highShelf', type: FilterTypeEnum.HSC },
  { id: 'notch', type: FilterTypeEnum.NO },
  { id: 'lowPass', type: FilterTypeEnum.LPQ },
  { id: 'highPass', type: FilterTypeEnum.HPQ },
  { id: 'bandPass', type: FilterTypeEnum.BP },
].map(({ id, type }) => ({ id, type, labelKey: FILTER_TYPE_NAME_KEYS[type] }));

/** A shape's place in the list; one that is not in it is drawn as a peak. */
export const curveShapeAt = (type: string): number =>
  Math.max(
    0,
    CURVE_SHAPES.findIndex((shape) => shape.type === type),
  );
