/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/*
 * The question card's only script (`assets/away-card.html`,
 * `src/main/awayCard.ts`). The page runs none of its own, so this puts its
 * words, its colours and its player's glyph in place from the address main
 * opened it with, says how large it came out, and says which key was pressed
 * and whether its box was ticked.
 * Two messages and nothing else of Electron's. Plain script, because a
 * sandboxed page's preload is loaded as a file and this window is opened with
 * none of the app's bundles behind it. The names are
 * `src/common/outOfSight.ts`'s and `awayCard.ts`'s, pinned to these by
 * `awayCardPage.test.ts`.
 */
// eslint-disable-next-line @typescript-eslint/no-require-imports -- a sandboxed preload has no other way to reach Electron
const { ipcRenderer } = require('electron');

const WORDS = ['what', 'title', 'detail', 'keep', 'free', 'always', 'foot'];
const COLOURS = ['accent', 'panel', 'base', 'text', 'muted'];

window.addEventListener('DOMContentLoaded', () => {
  const said = new URLSearchParams(window.location.search);
  WORDS.forEach((name) => {
    const place = document.getElementById(name);
    if (place) {
      place.textContent = said.get(name) ?? '';
    }
  });
  COLOURS.forEach((name) => {
    const colour = said.get(name);
    if (colour) {
      document.documentElement.style.setProperty(`--${name}`, colour);
    }
  });
  document.body.dataset.player =
    said.get('player') === 'karaoke' ? 'karaoke' : 'video';
  const box = document.getElementById('for-good');
  const close = document.getElementById('close');
  close?.setAttribute('aria-label', said.get('close') ?? '');
  [
    ['keep', 'keep'],
    ['free', 'free'],
    ['close', 'closed'],
  ].forEach(([key, answer]) => {
    document
      .getElementById(key)
      ?.addEventListener('click', () =>
        ipcRenderer.send(
          'out-of-sight-card-answer',
          answer,
          box?.checked === true,
        ),
      );
  });
  // Laid out with its words in it, which is when its height is known: main
  // sizes the window to it and shows it then.
  requestAnimationFrame(() => {
    const size = document.getElementById('card')?.getBoundingClientRect();
    if (size) {
      ipcRenderer.send('out-of-sight-card-drawn', {
        width: Math.ceil(size.width),
        height: Math.ceil(size.height),
      });
    }
  });
});
