/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

import { WORLD_FONT_FILES } from './worldFontFiles';

/**
 * The `scene-fonts` worker script (`webpack.dspWorklet.ts`): every font
 * file inlined, set as the one global `worldWords.ts` reads. A scene worker
 * pulls it in with `importScripts` the first time a world with words is
 * built, so a world without words never loads a byte of a font.
 */
(globalThis as { fluidEqWorldFonts?: unknown }).fluidEqWorldFonts =
  WORLD_FONT_FILES;
