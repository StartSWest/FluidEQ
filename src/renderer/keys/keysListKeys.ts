/* Copyright (C) 2026 Ivan Carmenates Garcia. SPDX-License-Identifier: GPL-3.0-or-later */

import shortcutLetter from '../utils/shortcutLetter';

/**
 * The key that opens the list of keys, and the keyboard while it is open.
 *
 * One listener on the window, added as this module loads and so ahead of
 * every other: a page's shortcuts listen there too, some in the same capture
 * phase, and the first one added is the first to hear. While the list is up,
 * pressing Ctrl+W asks what Ctrl+W does and must not walk the graph behind
 * it, nor Space play the song in the Karaoke Maker.
 */

type TReader = (event: KeyboardEvent) => void;

let reader: TReader | undefined;
let opener: (() => void) | undefined;

/**
 * Ctrl+K, ⌘K on a Mac. K for keys: Ctrl+/ needs Shift on a Spanish or a
 * German keyboard, and F1 is the guide's.
 */
const isListKey = (event: KeyboardEvent): boolean =>
  (event.ctrlKey || event.metaKey) &&
  !event.altKey &&
  !event.shiftKey &&
  !event.repeat &&
  shortcutLetter(event) === 'k';

const onKey = (event: KeyboardEvent) => {
  if (reader) {
    event.stopImmediatePropagation();
    reader(event);
    return;
  }
  if (opener && event.type === 'keydown' && isListKey(event)) {
    event.preventDefault();
    event.stopImmediatePropagation();
    opener();
  }
};

window.addEventListener('keydown', onKey, true);
window.addEventListener('keyup', onKey, true);

/**
 * Opens the list from anywhere but the Help menu, which owns it: the actions
 * menu, while it holds Help's entries.
 */
export const requestKeysList = () => opener?.();

/** `open` answers the list's key until the returned function is called. */
export const answerListKey = (open: () => void) => {
  opener = open;
  return () => {
    if (opener === open) {
      opener = undefined;
    }
  };
};

/** Every key goes to `read` and to nothing else, until the list is gone. */
export const readEveryKey = (read: TReader) => {
  reader = read;
  return () => {
    if (reader === read) {
      reader = undefined;
    }
  };
};
