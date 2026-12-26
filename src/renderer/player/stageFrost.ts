/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import type { ISceneFrostPane } from '../graph/sceneFrost';

/**
 * The glass of the amp's panes over its Backdrop, as the scene under them is
 * asked to frost it (`sceneFrost.ts`): the header's strip, and one pane from
 * the transport's top to the window's foot. Their colour is the stylesheet's
 * (`_miniPlayerStage.scss`), which lays it over the same two places.
 */

/** A little richer than the picture, as the glass has always been. */
const FROST_SATURATE = 1.15;

export interface IStageGlass {
  /** The stage's height, in CSS pixels, and where its glass lies on it. */
  height: number;
  headerFoot: number;
  frostTop: number;
}

export const stageFrostPanes = (
  { height, headerFoot, frostTop }: IStageGlass,
  blurPx: number,
): readonly ISceneFrostPane[] => {
  if (!(height > 0) || !(blurPx > 0)) {
    return [];
  }
  const share = (at: number) => Math.min(1, Math.max(0, at / height));
  return [
    [0, 0, 1, share(headerFoot)] as const,
    [0, share(frostTop), 1, 1] as const,
  ]
    .filter(([, top, , bottom]) => bottom > top)
    .map((rect) => ({
      rect,
      blur: blurPx / height,
      saturate: FROST_SATURATE,
    }));
};
