/* FluidEQ — GPL-3.0-or-later */
import type { WebContents } from 'electron';

/**
 * A WINDOW NOBODY CAN SEE, TOLD TO ITS PAGE. Windows tells Chromium when a
 * window is under another one, and its page is then hidden: every drawing
 * loop of FluidEQ's stops on that (`document.hidden`). FluidEQ's window on
 * Linux is an XWayland one (`linuxWindowBackend.ts`: X11 is where a window
 * can be placed), and nothing tells an X11 client it is covered, on another
 * workspace or behind the lock. Its page went on drawing for nobody: a
 * resting window with a browser maximized over it took some three quarters
 * of a processor core on a laptop (the page, graphics and Shell composing
 * its frames together, measured 2026-12-26), and nothing at all once its
 * page was told.
 *
 * Shell knows what is seen, so its companion extension says it
 * (`WatchSeen`), through the helper that already carries the window's
 * colour to it (`linuxDesktopColour.ts` starts it and hands its lines
 * here), and each page that asked is told at every change
 * (`renderer/shell/windowCovered.ts` makes a hidden page of it). Without the
 * extension, with one from before this method, or off GNOME, nobody says
 * anything and the window is seen, as it always was.
 */

export const WINDOW_COVERED_WATCH = 'window-covered-watch';
export const WINDOW_COVERED_CHANGED = 'window-covered-changed';

/** What a line of the helper says: covered, not covered, or nothing. */
export const coveredFromLine = (line: string): boolean | undefined => {
  const word = line.trim();
  if (word === 'unseen') {
    return true;
  }
  return word === 'seen' ? false : undefined;
};

/** Whole lines out of chunks that end anywhere. */
export const createLineReader = (onLine: (line: string) => void) => {
  let held = '';
  return (chunk: string) => {
    const lines = (held + chunk).split('\n');
    held = lines.pop() ?? '';
    lines.forEach(onLine);
  };
};

let covered = false;
const pages = new Set<WebContents>();

const say = (next: boolean) => {
  if (next === covered) {
    return;
  }
  covered = next;
  pages.forEach((page) => {
    if (!page.isDestroyed()) {
      page.send(WINDOW_COVERED_CHANGED, covered);
    }
  });
};

const readWords = createLineReader((line) => {
  const next = coveredFromLine(line);
  if (next !== undefined) {
    say(next);
  }
});

/** What the desktop's helper wrote, in whatever pieces it came. */
export const desktopHelperSaid = (chunk: string) => readWords(chunk);

/**
 * The helper has ended. Nobody is left to say the window is seen again, so
 * it is: told it was covered and then left alone, it would stand still for
 * good.
 */
export const desktopHelperGone = () => say(false);

/**
 * A page asks to be told, and is answered with what stands now. Asked by
 * the page and not sent to every window: only a page that makes a hidden
 * page of it has any use for it.
 */
export const watchLinuxWindowCovered = (page: WebContents): boolean => {
  if (!pages.has(page)) {
    pages.add(page);
    page.once('destroyed', () => pages.delete(page));
  }
  return covered;
};
