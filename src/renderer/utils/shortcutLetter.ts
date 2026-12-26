/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

const LATIN_LETTER = /^[a-z]$/i;

/** Marks as well: in Hindi's INSCRIPT, W and S type vowel signs. */
const OTHER_ALPHABET = /^(?!\p{Script=Latin})[\p{L}\p{M}]/u;

/**
 * The Latin letter a press stands for in a shortcut, in lower case, or
 * nothing when it is not a letter's key.
 *
 * `event.key` is what the layout types, so with Russian active Ctrl+W arrives
 * as `ц`, and a handler that waits for a `w` never answers. There the letter
 * printed at the key's place (`event.code`) is the one meant.
 *
 * Only a letter of another alphabet is read by its place. A Latin layout
 * types all of its letters somewhere, and what stands in the US place of one
 * can be a comma (Dvorak's W) or an `é` (bépo's): read by place too, the
 * shortcut would answer two keys. Hebrew's W, which types an apostrophe,
 * cannot be told from those and stays unanswered. Nor is a press with Alt
 * read by place: ⌥Z types `Ω` on a Mac whose layout is Latin.
 */
const shortcutLetter = (
  event: Pick<KeyboardEvent, 'key' | 'code' | 'altKey'>,
): string | undefined => {
  if (LATIN_LETTER.test(event.key)) {
    return event.key.toLowerCase();
  }
  if (event.altKey || !OTHER_ALPHABET.test(event.key)) {
    return undefined;
  }
  return /^Key([A-Z])$/.exec(event.code)?.[1].toLowerCase();
};

export default shortcutLetter;
