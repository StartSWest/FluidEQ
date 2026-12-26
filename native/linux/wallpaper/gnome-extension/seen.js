/* FluidEQ — GPL-3.0-or-later */
/**
 * Whether anybody can see a window of FluidEQ's.
 *
 * FluidEQ's window is an XWayland one, and nothing tells an X11 client that
 * its window is under another, on another workspace or behind the lock: its
 * page went on drawing the graph, the wave and the meters at the display's
 * rate for nobody, some three quarters of a processor core on a laptop with a
 * browser maximized over it. Shell knows, so Shell says (`WatchSeen` in
 * `extension.js`), and the page rests as it does on Windows, which tells a
 * covered window by itself.
 *
 * Apart from Shell so it can be tried without one. It errs towards seen: only
 * a single window that holds the whole of FluidEQ's covers it, so two windows
 * that hide it between them leave it drawing, which costs what it always
 * cost. Said to be unseen while a part of it shows would leave a picture
 * standing still in sight.
 */

const holds = (outer, inner) =>
  outer.x <= inner.x &&
  outer.y <= inner.y &&
  outer.x + outer.width >= inner.x + inner.width &&
  outer.y + outer.height >= inner.y + inner.height;

/**
 * `windows` are the ones the desktop stacks, lowest first, each as
 * `{ pid, isShown, rect }`: `isShown` is false for one that is minimized or
 * on another workspace, and such a window neither is seen nor covers.
 *
 * `isArranging` is the overview, or a window being moved or sized by hand:
 * every shown window is in sight then, or about to be, whatever lies over it.
 */
const isAppSeen = ({ pid, windows, isLocked, isArranging }) => {
  if (isLocked) {
    return false;
  }
  return windows.some((window, at) => {
    if (window.pid !== pid || !window.isShown) {
      return false;
    }
    if (isArranging) {
      return true;
    }
    return !windows
      .slice(at + 1)
      .some(
        (above) =>
          above.pid !== pid && above.isShown && holds(above.rect, window.rect),
      );
  });
};

export default isAppSeen;
