/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import { createContext } from 'react';

export interface IHelpColumn {
  /** The article's reading width, which every capture is drawn to. */
  readonly width: number;
  /** The window's height, which caps how tall a capture is drawn. */
  readonly height: number;
}

/**
 * The guide's column, measured once for every capture in it. Each capture
 * used to measure itself after mounting, which put it on screen at no size
 * and then at its own: a search that went to a passage below a capture that
 * had just appeared landed where the passage was before the capture grew.
 * Every capture shares one column, so a capture that mounts now is drawn at
 * its final size from its first paint.
 */
export const HelpColumnContext = createContext<IHelpColumn | undefined>(
  undefined,
);

/**
 * The guide's scrolling article, which a live figure watches to be drawn as
 * the reader nears it (`live/useNearView`). `null` outside the guide: the
 * window's own viewport.
 */
export const HelpScrollContext = createContext<Element | null>(null);

/**
 * Whether the article draws its pictures at all: false while the guide shows
 * a figure enlarged over it, which covers the article whole. A capture is
 * taken down then (`live/useNearView`) and a live figure stands still
 * (`live/useDrawing`). True outside the guide.
 */
export const HelpDrawsContext = createContext(true);

/**
 * Whether any of a live figure shows, for what moves in it: the made-up music
 * a figure plays (`live/HelpMusic`) stops while nobody can see it. True
 * outside the guide and in the lightbox.
 */
export const HelpShowsContext = createContext(true);
