/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>
SPDX-License-Identifier: GPL-3.0-or-later
*/

/**
 * A WINDOW NOBODY CAN SEE IS A HIDDEN PAGE, ON LINUX TOO.
 *
 * Everything the window draws stops on `document.hidden` and starts again on
 * `visibilitychange`: the graph, the wave, the meters, a scene, the live
 * capture that feeds them. On Windows the browser sets it for a window under
 * another one. On Linux FluidEQ's window is an XWayland one and nothing tells
 * the browser it is covered, on another workspace or behind the lock, so the
 * page stayed "seen" and drew for nobody: three quarters of a processor core
 * for a resting window under a maximized browser, on a laptop, and nothing
 * once it was told (2026-12-26).
 *
 * The desktop's shell knows, and says it through main
 * (`main/linux/linuxWindowCovered.ts`). Here the page is made to answer as a
 * hidden one for as long: `document.hidden` and `visibilityState` say so and
 * `visibilitychange` is told, which is all the window's own code asks. The
 * browser itself goes on believing the page is seen, so the animations a
 * stylesheet runs are held by a rule of this file's.
 *
 * Whoever moves a pointer or presses a key in the window is looking at it,
 * whatever anybody said: that uncovers it at once, so a wrong word from the
 * desktop is never a window that stands still under a hand.
 */

const COVERED = 'data-window-covered';

/** Every animation a stylesheet runs, held where it stands. */
const HELD = `html[${COVERED}] *, html[${COVERED}] *::before, html[${COVERED}] *::after { animation-play-state: paused !important; }`;

/** What the browser itself answers for `name`, under whatever is put over it. */
const ownAnswer = (doc: Document, name: 'hidden' | 'visibilityState') => {
  const own = Object.getOwnPropertyDescriptor(Document.prototype, name)?.get;
  return () => (own ? own.call(doc) : undefined);
};

export interface IPageCover {
  /** The desktop's word: covered, or seen again. */
  set(isCovered: boolean): void;
  isCovered(): boolean;
  /** The page as the browser alone answers for it. */
  stop(): void;
}

/** Puts the cover's answer over the page's own. */
export const coverPage = (target: Window = window): IPageCover => {
  const doc = target.document;
  const isOwnHidden = ownAnswer(doc, 'hidden');
  const ownState = ownAnswer(doc, 'visibilityState');
  let isCovered = false;

  Object.defineProperty(doc, 'hidden', {
    configurable: true,
    get: () => isCovered || isOwnHidden() === true,
  });
  Object.defineProperty(doc, 'visibilityState', {
    configurable: true,
    get: () => (isCovered ? 'hidden' : ownState()),
  });

  // A sheet of the page's own making: the window's stylesheets are a list
  // kept in order (`styles/cascade.ts`), and this rule answers none of them.
  let sheet: CSSStyleSheet | undefined;
  if (typeof CSSStyleSheet === 'function' && 'adoptedStyleSheets' in doc) {
    try {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(HELD);
      doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet];
    } catch {
      // No such sheets here: the loops rest all the same.
      sheet = undefined;
    }
  }

  const set = (next: boolean) => {
    if (next === isCovered) {
      return;
    }
    // Asked before the cover changes: told only when the page's answer does.
    const wasHidden = doc.hidden;
    isCovered = next;
    doc.documentElement.toggleAttribute(COVERED, next);
    if (doc.hidden !== wasHidden) {
      doc.dispatchEvent(new Event('visibilitychange'));
    }
  };
  const uncover = () => set(false);
  const HANDS = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const;
  HANDS.forEach((name) =>
    target.addEventListener(name, uncover, { capture: true, passive: true }),
  );

  return {
    set,
    isCovered: () => isCovered,
    stop: () => {
      set(false);
      HANDS.forEach((name) =>
        target.removeEventListener(name, uncover, { capture: true }),
      );
      // The page's own answers are on its prototype, under these.
      Reflect.deleteProperty(doc, 'hidden');
      Reflect.deleteProperty(doc, 'visibilityState');
      if (sheet) {
        doc.adoptedStyleSheets = doc.adoptedStyleSheets.filter(
          (adopted) => adopted !== sheet,
        );
      }
    },
  };
};

/**
 * Follows the desktop's word for this window. Only where the desktop gives
 * one (`watchWindowCovered` is the bridge's, on Linux): the browser's own
 * answer is the whole truth everywhere else.
 */
const watchWindowCovered = (): (() => void) => {
  const watch = window.electron?.ipcRenderer?.watchWindowCovered;
  if (window.electron?.platform !== 'linux' || !watch) {
    return () => undefined;
  }
  const cover = coverPage();
  const unwatch = watch(cover.set);
  return () => {
    unwatch();
    cover.stop();
  };
};

export default watchWindowCovered;
