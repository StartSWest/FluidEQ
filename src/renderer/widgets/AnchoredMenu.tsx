/*
<FluidEQ: System-wide parametric audio equalizer interface>
Copyright (C) <2026>  <Ivan Carmenates Garcia>

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.

You should have received a copy of the GNU General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import {
  CSSProperties,
  ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import bottomInset from '../utils/shellInset';
import useExitAnimation from '../utils/useExitAnimation';
import {
  bandOf,
  type IMenuFrame,
  MENU_GAP,
  MENU_MARGIN,
  type IMenuPlaced,
  menuRoom,
  placeFrame,
  type TMenuAlign,
  type TMenuSide,
} from './menuFrame';

/**
 * A menu that opens over everything, from a control that is inside a box which
 * clips.
 *
 * A `z-index` cannot do this and it is worth being precise about why: the EQ
 * panel is a scroll container, and a scroll container clips its descendants
 * absolutely. Stacking order decides what is drawn in front of what among
 * things that are drawn at all — it has no bearing on a box that was cut off at
 * its ancestor's edge. A dropdown near the bottom of that panel was therefore
 * losing its lower half no matter what number it carried.
 *
 * So the menu is rendered into `document.body`, outside the clip, and told
 * where to be from the trigger's own position on screen. Being out of the DOM
 * flow is also what lets it cover the graph, which is a sibling of the panel
 * rather than a descendant.
 *
 * Downward by preference, upward when that does not fit, and scrolling when
 * neither does.
 *
 * Downward because of where these triggers are: a toolbar at the TOP of a
 * panel. Opening up puts the list over the panel's own heading and the tab
 * strip above it, which is the furniture that says where you are; opening
 * down puts it over the panel's contents, which is what a menu is expected to
 * cover while it is open.
 *
 * It preferred up for a while, and before that it only went up, on a fixed
 * guess at how much room a menu needs — which held until the voicing list grew
 * genre entries and became twice as tall as the guess. A menu that opens into
 * a space it does not fit in loses its far end silently, and the far end is
 * where the new entries are. Hence the measurement below, whichever side is
 * preferred.
 *
 * So the menu is measured, and the answer is the side it actually fits on. If
 * neither side can hold it, it takes the larger side and scrolls — because a
 * menu that is a little awkward to use is still usable, and one whose last three
 * items are off-screen is not.
 *
 * That choice is made once, when the menu opens, and kept while it stays open
 * (`ISideDecision`). The side used to be chosen again from the menu's own
 * height at every scroll, resize, animation end and transition end — and a
 * panel whose height animates between its views (Auto EQ's Manage, a section
 * opening) ends a transition of its own at every change, so it jumped above
 * its button as it grew and back below as it shrank (Ivan, 2026-11-26: "this
 * menu grows and swaps top/bottom ... annoying"). Content that outgrows its
 * side now scrolls inside the menu, which the surface already allows
 * (`menu-surface`). Only the window being resized or the trigger moving
 * decides again, because then the room on each side really is different.
 */

const OFFSET = MENU_GAP;
const MARGIN = MENU_MARGIN;

/**
 * Right-aligned to the trigger, like every other menu here, and held inside
 * the window at BOTH edges.
 *
 * Clamping only the right one was half the job: a wide menu hanging off a
 * trigger near the left of the window grew leftwards past x=0 and the first
 * part of every row in it was cut off the screen. The second term is the
 * furthest right it can sit before that happens, which is the window less a
 * margin and its own width.
 *
 * A menu centred on its trigger has no edge of its own to be nudged from.
 */
const horizontalFrom = (
  rect: DOMRect,
  menuWidth: number,
  align: TMenuAlign,
  nudge: number,
): { left: number } | { right: number } => {
  if (align === 'center') {
    const left = rect.left + (rect.width - menuWidth) / 2;
    return {
      left: Math.max(
        MARGIN,
        Math.min(left, window.innerWidth - MARGIN - menuWidth),
      ),
    };
  }
  const edge = (align === 'left' ? rect.left : rect.right) + nudge;
  return align === 'left'
    ? {
        left: Math.max(
          MARGIN,
          Math.min(edge, window.innerWidth - MARGIN - menuWidth),
        ),
      }
    : {
        right: Math.min(
          Math.max(MARGIN, window.innerWidth - edge),
          Math.max(MARGIN, window.innerWidth - MARGIN - menuWidth),
        ),
      };
};

/**
 * The side an open menu chose, and what it was chosen against: the trigger's
 * top and bottom and the window's size. While all four are what they were,
 * the side is kept, whatever the menu's content does.
 */
interface ISideDecision {
  side: TMenuSide;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

/** The side still stands: nothing that decides the room on each side moved. */
const keptSide = (decision: ISideDecision | undefined, rect: DOMRect) =>
  decision &&
  decision.top === rect.top &&
  decision.bottom === rect.bottom &&
  decision.width === window.innerWidth &&
  decision.height === window.innerHeight
    ? decision.side
    : undefined;

const positionFrom = (
  rect: DOMRect,
  menuHeight: number,
  menuWidth: number,
  heightLimit: number | undefined,
  align: TMenuAlign,
  kept: TMenuSide | undefined,
) => {
  const limit = heightLimit ?? Infinity;
  const roomAbove = rect.top - OFFSET - MARGIN;
  // The now-playing bar is not room. Without this the menu opened downward
  // into space the bar is standing in and its last rows sat behind the
  // transport with nothing to say they were there — the same defect the
  // dropdown had fixed long ago and this one never learned.
  const roomBelow =
    window.innerHeight - rect.bottom - OFFSET - MARGIN - bottomInset();
  // Unmeasured on the first pass — height 0 fits anywhere, so this takes the
  // preferred side and the measured pass corrects it before the frame is
  // painted.
  const wanted = Math.min(menuHeight, limit);
  // A side already chosen while open stays, even with too little room for
  // the content: it scrolls rather than jumps (`ISideDecision`).
  const openUpward =
    kept === undefined
      ? wanted > roomBelow && roomAbove > roomBelow
      : kept === 'up';
  const style = {
    position: 'fixed' as const,
    // Anchored by the edge nearest the trigger in both directions, so the menu
    // grows away from the control rather than over it.
    ...(openUpward
      ? { bottom: window.innerHeight - rect.top + OFFSET }
      : { top: rect.bottom + OFFSET }),
    // And it comes out of that same edge (`menu-in` in _motion.scss): popping
    // from the corner nearest the trigger, since the menu is aligned to it,
    // and folding open about the edge that meets it.
    '--menu-origin': `${openUpward ? 'bottom' : 'top'} ${align}`,
    '--menu-travel': openUpward ? '6px' : '-6px',
    '--menu-fold': openUpward ? '1' : '-1',
    maxHeight: Math.max(0, Math.min(limit, openUpward ? roomAbove : roomBelow)),
    ...horizontalFrom(rect, menuWidth, align, 0),
  };
  const side: TMenuSide = openUpward ? 'up' : 'down';
  return { style, side };
};

/**
 * A framed menu stands where its reader put it (`placeFrame`), on one side
 * of its trigger and never over it: its top and height are set outright,
 * never capped after the fact, so the edge being dragged is the only one
 * that moves.
 *
 * A menu that fits its content instead (`fitFrame`) takes the frame's
 * height as its cap, and is held by the edge that meets the trigger: a short
 * list stays as short as it always was, a long one uses the height its
 * reader gave it, and a search that narrows the list shrinks it towards the
 * trigger as every other menu here does.
 */
const framedFrom = (
  rect: DOMRect,
  frame: IMenuFrame,
  align: TMenuAlign,
  gap: number,
  minHeight: number,
  fit: boolean,
) => {
  const band = bandOf(rect, gap);
  const placed = placeFrame(frame, band, menuRoom(), minHeight);
  const width = Math.min(frame.width, window.innerWidth - 2 * MARGIN);
  const up = placed.side === 'up';
  let vertical;
  if (!fit) {
    vertical = { top: placed.top, height: placed.height };
  } else if (up) {
    vertical = { bottom: window.innerHeight - band.top };
  } else {
    vertical = { top: placed.top };
  }
  const across = horizontalFrom(rect, width, align, frame.nudge);
  const left =
    'left' in across ? across.left : window.innerWidth - across.right - width;
  const style = {
    position: 'fixed' as const,
    ...vertical,
    maxHeight: placed.height,
    // Never wider than the window less its margins; a window resized while
    // it is open places it again (`resize` below).
    width,
    // Out of the edge that meets the trigger, as every menu here.
    '--menu-origin': `${up ? 'bottom' : 'top'} ${align}`,
    '--menu-travel': up ? '6px' : '-6px',
    '--menu-fold': up ? '1' : '-1',
    ...across,
  };
  return { style, side: placed.side, left, width };
};

/**
 * How tall the menu would be with no cap, which is what choosing a side needs.
 *
 * `scrollHeight` answers that for a menu that scrolls as a whole. A menu that
 * holds a search row and actions still and scrolls only the list between them
 * is never taller than its cap — the list is what overflows — so it marks that
 * list, and what the list is hiding is added back. Without that it would
 * measure as a perfect fit at any cap and never open towards the side with
 * room.
 */
const wantedHeight = (menu: HTMLElement) =>
  Array.from(
    menu.querySelectorAll<HTMLElement>('[data-anchored-menu-scroll]'),
  ).reduce(
    (height, list) => height + list.scrollHeight - list.clientHeight,
    menu.scrollHeight,
  );

const AnchoredMenu = ({
  anchor,
  isOpen,
  className,
  role = 'menu',
  ariaLabel,
  maxHeight,
  align = 'right',
  frame,
  frameGap = MENU_GAP,
  minFrameHeight = 0,
  fitFrame = false,
  onPlace,
  exitName = 'menu-out',
  style,
  children,
}: {
  /** The control it hangs off. Its position on screen is the whole input. */
  anchor: HTMLElement | null;
  isOpen: boolean;
  className: string;
  /** `none` for a frame round something that names itself. */
  role?: 'menu' | 'dialog' | 'none';
  ariaLabel?: string;
  /** Optional caller cap, still constrained by the available window space. */
  maxHeight?: number;
  align?: TMenuAlign;
  /**
   * The size and place the reader gave it, for a menu that is a window
   * (`IMenuFrame`). It then stands where it was put, `maxHeight` aside.
   */
  frame?: IMenuFrame;
  /** How far a framed menu stands from its trigger; under 0, over its edge. */
  frameGap?: number;
  /**
   * The smallest a framed menu may be: the side it was put on keeps it
   * while that side has room for this much (`placeFrame`).
   */
  minFrameHeight?: number;
  /** A framed menu as tall as its content, up to the frame's height. */
  fitFrame?: boolean;
  /**
   * Where a framed menu was drawn, each time it is, and nothing once it is
   * closing: for a control that is one panel with its menu. A stable
   * function, or the menu is placed again on every render.
   */
  onPlace?: (placed: IMenuPlaced | undefined) => void;
  /** The keyframes it leaves by, when not every menu's own. */
  exitName?: string;
  /** Custom properties for the menu's own stylesheet. */
  style?: CSSProperties;
  children: ReactNode;
}) => {
  const [placement, setPlacement] = useState<{
    style: CSSProperties;
    side: TMenuSide;
  }>();
  // The menu element itself, as state rather than a ref, because placing it
  // depends on its measured height and a ref would not re-run the effect when
  // it arrives.
  const [menu, setMenu] = useState<HTMLDivElement | null>(null);
  // Still drawn while it leaves, so it goes back into its control instead of
  // blinking out.
  const exit = useExitAnimation(isOpen, exitName, menu);
  // The side chosen when it opened, kept while it stays open.
  const decision = useRef<ISideDecision | undefined>(undefined);
  // Where it was last drawn, for its way out.
  const lastPlaced = useRef<IMenuPlaced | undefined>(undefined);
  const isLeaving = exit.present;
  // Read apart, so a new object with the same numbers places nothing again.
  const frameWidth = frame?.width;
  const frameNudge = frame?.nudge;
  const frameSide = frame?.side;
  const frameHeight = frame?.height;

  useLayoutEffect(() => {
    if (!isOpen || !anchor) {
      // Closed, the choice goes with it: the next opening chooses afresh
      // from the room there is then.
      decision.current = undefined;
      // Said as leaving while its way out plays, so what it is one panel
      // with goes with it, and as gone once that ends.
      const last = lastPlaced.current;
      onPlace?.(isLeaving && last ? { ...last, closing: true } : undefined);
      if (!isLeaving) {
        lastPlaced.current = undefined;
      }
      return undefined;
    }
    const sized =
      frameWidth !== undefined &&
      frameNudge !== undefined &&
      frameSide !== undefined &&
      frameHeight !== undefined
        ? {
            width: frameWidth,
            nudge: frameNudge,
            side: frameSide,
            height: frameHeight,
          }
        : undefined;
    const place = () => {
      const rect = anchor.getBoundingClientRect();
      if (sized) {
        const { style: placedStyle, ...placed } = framedFrom(
          rect,
          sized,
          align,
          frameGap,
          minFrameHeight,
          fitFrame,
        );
        setPlacement({ style: placedStyle, side: placed.side });
        lastPlaced.current = placed;
        onPlace?.(placed);
        return;
      }
      const placed = positionFrom(
        rect,
        // Not `offsetHeight`, which would report the cap, which would then
        // look like a perfect fit when the side is chosen. See `wantedHeight`.
        menu ? wantedHeight(menu) : 0,
        // Width is the opposite case: `offsetWidth` is what it occupies, and
        // what has to be kept inside the window. Zero on the first pass, so
        // the clamp is inert until the measured pass corrects it.
        menu?.offsetWidth ?? 0,
        maxHeight,
        align,
        keptSide(decision.current, rect),
      );
      // Chosen only from a measured menu: the first pass has no height yet,
      // and a side taken from it would be a guess kept for the menu's life.
      if (menu) {
        decision.current = {
          side: placed.side,
          top: rect.top,
          bottom: rect.bottom,
          width: window.innerWidth,
          height: window.innerHeight,
        };
      }
      setPlacement(placed);
    };
    place();
    // Anything that moves the trigger moves the menu. `true` on the scroll
    // listener catches scrolling inside the panel as well as the window, which
    // is the case that actually happens here — the trigger is in a toolbar
    // above a list that scrolls under it.
    window.addEventListener('scroll', place, true);
    window.addEventListener('resize', place);
    // And anything that moved it by animating: a trigger inside a panel that
    // is still growing in was measured mid-growth, and the menu stayed where
    // the trigger had been — 38px above a gradient point in the look editor,
    // opened while the editor slid in. Its end is the signal that the
    // trigger has arrived; nothing else fires when a transform settles.
    window.addEventListener('animationend', place, true);
    window.addEventListener('transitionend', place, true);
    return () => {
      window.removeEventListener('scroll', place, true);
      window.removeEventListener('resize', place);
      window.removeEventListener('animationend', place, true);
      window.removeEventListener('transitionend', place, true);
    };
  }, [
    anchor,
    isOpen,
    menu,
    maxHeight,
    align,
    frameWidth,
    frameNudge,
    frameSide,
    frameHeight,
    frameGap,
    minFrameHeight,
    fitFrame,
    onPlace,
    isLeaving,
  ]);

  // Taken out of the page while open - its control gone with it - it stands
  // nowhere any more, which nothing above says.
  useEffect(() => () => onPlace?.(undefined), [onPlace]);

  if (!exit.present || !placement || typeof document === 'undefined') {
    return null;
  }

  return createPortal(
    <div
      ref={setMenu}
      className={className}
      style={{ ...style, ...placement.style }}
      role={role}
      aria-label={ariaLabel}
      data-anchored-menu
      // Which side of its trigger it stands on: a framed menu's grips stand
      // on the edges away from the trigger.
      data-side={placement.side}
      // Leaving: out of reach and out of the accessibility tree while it
      // plays, so nothing can be pressed on a menu that is already gone.
      data-closing={exit.closing ? '' : undefined}
      inert={exit.closing}
      onAnimationEnd={exit.onAnimationEnd}
    >
      {children}
    </div>,
    document.body,
  );
};

/**
 * Whether a click landed inside one of these.
 *
 * Every menu here closes on a press elsewhere, and every one of those tests
 * asks whether the press was inside the trigger's own element. Once the menu is
 * portalled it is not — so without this, pressing an item counted as pressing
 * outside, the menu was torn down on `mousedown`, and the `click` that would
 * have chosen something never reached anything. The menu simply shut and did
 * nothing, which is a particularly baffling way for a control to fail.
 */
export const isInsideAnchoredMenu = (target: EventTarget | null) =>
  Boolean((target as Element | null)?.closest?.('[data-anchored-menu]'));

export default AnchoredMenu;
