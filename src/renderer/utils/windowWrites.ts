/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

/**
 * THE WINDOW'S COLOURS WRITTEN FIRST, AND TOLD ONCE.
 *
 * Whoever hears of a new Brightness, a new sky or a new ramp of stops reads
 * the colours back from the root, and a computed style is only as cheap as the
 * document is clean. Told as each was written, ahead of the rest of a theme,
 * they read, the rest went on, and they read again: one theme put on restyled
 * the whole window four or five times, some 1,900 elements each (counted
 * 2026-12-22). Told after all of it, the first to ask pays for everybody.
 */
let writing = 0;
const owed = new Set<() => void>();

/** Tells now, or once what is being written is all on, each teller once. */
export const tellOnceWritten = (tell: () => void) => {
  if (writing > 0) {
    owed.add(tell);
  } else {
    tell();
  }
};

/** Runs `write`, and tells of what it changed when the outermost one is done. */
export const writeThenTell = (write: () => void) => {
  writing += 1;
  try {
    write();
  } finally {
    writing -= 1;
    if (writing === 0) {
      const telling = [...owed];
      owed.clear();
      telling.forEach((tell) => tell());
    }
  }
};
