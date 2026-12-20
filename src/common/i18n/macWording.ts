/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * Whether this process speaks to somebody at a Mac.
 *
 * The interface was written for Windows, and some of its lines name Windows'
 * own things: Explorer, Task Manager, the taskbar. Each of those has a Mac
 * line under `<key>.mac` in its language's `mac.ts`, and the dictionary
 * hands that one over once this has been told the platform is a Mac
 * (`withMacWording`) — so a line is given its Mac wording in one place and
 * every caller gets it.
 *
 * Said once per process, before anything is drawn. Nothing says it on
 * Windows or Linux, where no line is ever looked up twice.
 */
let speaksMac = false;

export const setWordingPlatform = (platform: string | undefined): void => {
  speaksMac = platform === 'darwin';
};

/**
 * A language's dictionary that says a Mac's own line wherever it has one.
 *
 * Each language wraps its own (`<locale>/index.ts`), so `translate` reads a
 * line exactly as it does on main and finds the Mac's wording there. It used
 * to be `translate` that looked the Mac line up first, and that cost twice:
 * a merge conflict in the one function every screen calls, and the record
 * of the code each look's still was drawn by (`lookStillsFresh.test.ts`)
 * reading all 101 looks as stale on this branch, since every one of them
 * runs `translate`.
 */
export const withMacWording = <TDictionary extends object>(
  dictionary: TDictionary,
): TDictionary =>
  new Proxy(dictionary, {
    get: (target, key, receiver): unknown => {
      if (speaksMac && typeof key === 'string') {
        const own: unknown = Reflect.get(target, `${key}.mac`, receiver);
        if (typeof own === 'string') {
          return own;
        }
      }
      return Reflect.get(target, key, receiver);
    },
  });
