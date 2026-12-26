/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * WHY A PART OF A PACK WAS NOT TAKEN, for the tool that makes packs. The app
 * drops what it cannot use and draws the rest without a word, which is right
 * for somebody wearing a theme and useless to its maker: a strength of 0.9
 * read as 0.35 looked like a theme that came out pale.
 *
 * The reader says each refusal where it makes it, so the two cannot disagree.
 * A code may be added later; none changes its meaning.
 */
export const LOOK_REFUSAL_CODES = [
  'not-an-object',
  'out-of-range',
  'not-a-colour',
  'not-a-choice',
  'no-such-picture',
  'not-known',
  'incomplete',
  'wrong-side',
  'no-hardest',
  'words-unreadable',
  'too-many-pictures',
  'too-many-layers',
] as const;
export type TLookRefusalCode = (typeof LOOK_REFUSAL_CODES)[number];

export interface ILookRefusal {
  /** The path as in the file: `theme.surfaces.panes.strength`. */
  at: string;
  wrong: TLookRefusalCode;
  /** What was read in its place; absent when it was dropped. */
  read?: number | string;
  /** With `out-of-range`: the least and the most. */
  range?: readonly [number, number];
  /** With `words-unreadable`: the worst of the three inks, and what it stands at. */
  contrast?: number;
  ink?: string;
  /** With the words: the surface that does not say what they stand on. */
  on?: string;
}

export type TLookRefuse = (refusal: ILookRefusal) => void;

/** What the app gives the reader: it draws the rest and says nothing. */
export const refuseSilently: TLookRefuse = () => undefined;
