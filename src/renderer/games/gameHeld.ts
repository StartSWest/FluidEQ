/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * THE GAME BEING WAITED ON THE END OF, KEPT THROUGH THE PAGE'S SLEEP.
 *
 * A game's sound stays on until its program ends, and what gives the music
 * sound back is main saying that program ended (`useGameSound`). The window
 * knew which program that was only while its page lived: it was a value in
 * memory. A page let go while somebody plays (`main/windowPage.ts`) is woken
 * for that very news, a new page that remembered nothing, and so answered
 * "not the game I am waiting on" and left the game's sound on for good.
 *
 * Kept with the session and not with the settings: it is about a program
 * running now, gone with the window, and a page loaded again in the same
 * window finds it.
 */

const KEY = 'fluideq.gameHeld';

export interface IGameHeld {
  /** The program whose end is waited on. */
  pid: number;
  /** The game whose own sound was put on for it. */
  gameId: string;
}

export const readGameHeld = (): IGameHeld | undefined => {
  try {
    const raw: unknown = JSON.parse(
      window.sessionStorage.getItem(KEY) ?? 'null',
    );
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      return undefined;
    }
    const { pid, gameId } = raw as Record<string, unknown>;
    return typeof pid === 'number' &&
      Number.isInteger(pid) &&
      pid > 0 &&
      typeof gameId === 'string' &&
      gameId !== ''
      ? { pid, gameId }
      : undefined;
  } catch {
    // Nothing kept, or nothing that can be read: no game is waited on.
    return undefined;
  }
};

export const keepGameHeld = (held: IGameHeld | undefined): void => {
  try {
    if (held) {
      window.sessionStorage.setItem(KEY, JSON.stringify(held));
    } else {
      window.sessionStorage.removeItem(KEY);
    }
  } catch {
    // A session that cannot be written to: held for this page's life only,
    // as it always was.
  }
};
