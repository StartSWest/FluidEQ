/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import type { TPlusCategory } from 'common/plusGallery';
import type { IPainting } from './categoryPaintParts';
import PLACES from './categoryPaintingsPlaces';
import WORLDS from './categoryPaintingsWorlds';

/**
 * Each category's mark painted as a wallpaper of its own would look, in a
 * desktop's shape: its sky a gradient, everything before it plain shapes on
 * a 48×30 canvas, with no ids, so a mark drawn twice on a page never
 * collides. The same 22 FluidWallpapers' gallery draws
 * (FluidWallpapers `CategoryMark.tsx`), so a category looks the same in
 * both apps.
 */
const PAINTINGS = { ...PLACES, ...WORLDS } as Record<TPlusCategory, IPainting>;

export default PAINTINGS;
