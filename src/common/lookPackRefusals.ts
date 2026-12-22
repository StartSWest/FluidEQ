/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { readLookPack } from './lookPack';
import type { ILookRefusal } from './lookPackRefuse';

/**
 * What of a pack's pictures, of a theme's words and of its surfaces, of a
 * DSP skin's arrangement and its sides and of a knob's turned body this app
 * would not draw as they are written, and why: for the tool that makes packs
 * and the server that takes them in. The app itself never asks. The rest of a
 * pack (its frame, its plates, its instruments) is still dropped without a word,
 * and one that cannot be read at all is `readLookPack`'s to say.
 */
const lookPackRefusals = (text: string): ILookRefusal[] => {
  const refusals: ILookRefusal[] = [];
  readLookPack(text, (refusal) => refusals.push(refusal));
  return refusals;
};

export default lookPackRefusals;
