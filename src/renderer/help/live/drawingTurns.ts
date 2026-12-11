/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Whose turn it is to be drawn, and who is put away: the guide's live figures
 * take turns, one a frame, and the ones already drawn are kept.
 *
 * A live figure is a whole panel of the app. Two or three of them reach the
 * reader together when they jump to a chapter, and drawn in one go they were
 * one block of work between the press and the page moving; one a frame, the
 * page moves first, and the nearest to the middle of it is drawn first.
 *
 * And drawn once. A figure left behind used to be taken down two screens
 * away and built again on the way back, which is the slow part of reading a
 * guide up and down (Ivan, 2026-12-11: "perhaps there are some techniques to
 * cache UIs"). Now it stays, laid out and not painted (`content-visibility`
 * in `_helpLive.scss`), up to `KEPT` of them; past that the one the reader
 * left longest ago goes. Not without end, as it was until 2.6, when the guide
 * read through took 700 MB more than the guide opened.
 */

/** How many drawn figures are kept that the reader is not near. */
const KEPT = 24;

interface ITurn {
  readonly element: Element;
  readonly draw: () => void;
}

const waiting = new Set<ITurn>();
let asked: number | undefined;

/** How far an element's middle is from the window's. */
const distanceOf = ({ element }: ITurn) => {
  const { top, bottom } = element.getBoundingClientRect();
  return Math.abs((top + bottom) / 2 - window.innerHeight / 2);
};

const takeTurn = () => {
  asked = undefined;
  let nearest: ITurn | undefined;
  let least = Number.POSITIVE_INFINITY;
  waiting.forEach((turn) => {
    const distance = distanceOf(turn);
    if (distance < least) {
      least = distance;
      nearest = turn;
    }
  });
  if (!nearest) {
    return;
  }
  waiting.delete(nearest);
  if (waiting.size > 0) {
    asked = requestAnimationFrame(takeTurn);
  }
  nearest.draw();
};

/**
 * Draws `element`'s figure when its turn comes: from the next frame, one
 * figure a frame, the nearest to the middle of the window first. Returns
 * what gives the turn up.
 */
export const askForTurn = (element: Element, draw: () => void) => {
  const turn: ITurn = { element, draw };
  waiting.add(turn);
  asked ??= requestAnimationFrame(takeTurn);
  return () => {
    waiting.delete(turn);
    if (waiting.size === 0 && asked !== undefined) {
      cancelAnimationFrame(asked);
      asked = undefined;
    }
  };
};

/** Drawn and left behind, the longest ago first. */
const left = new Set<() => void>();

/**
 * Keeps a drawn figure the reader has gone past, which `putAway` would take
 * down; returns what takes it out again, as they come back to it.
 */
export const keepDrawn = (putAway: () => void) => {
  left.add(putAway);
  if (left.size > KEPT) {
    const [oldest] = left;
    left.delete(oldest);
    oldest();
  }
  return () => {
    left.delete(putAway);
  };
};
